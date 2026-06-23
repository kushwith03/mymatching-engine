import { execSync } from 'child_process';
import * as fs from 'fs';

async function run() {
  const prNumber = process.argv[2];
  if (!prNumber) {
    console.error('Error: No PR number provided.');
    process.exit(1);
  }

  const apiKey = process.env.ANTIGRAVITY_API_KEY;
  if (!apiKey) {
    console.error('Error: ANTIGRAVITY_API_KEY environment variable is missing.');
    process.exit(1);
  }

  console.log(`Starting automated AI review for PR #${prNumber}...`);

  // 1. Fetch the Diff
  let diff = '';
  try {
    const rawDiff = execSync(`gh pr diff ${prNumber}`, { encoding: 'utf-8' });
    const diffChunks = rawDiff.split('diff --git ');
    const filteredChunks = diffChunks.filter(chunk => {
      if (!chunk.trim()) return false;
      const firstLine = chunk.split('\n')[0];
      const isUnwanted = /package-lock\.json|pnpm-lock\.yaml|yarn\.lock|\.svg|\.map|dist\/|build\//.test(firstLine);
      return !isUnwanted;
    });
    diff = filteredChunks.length > 0 ? 'diff --git ' + filteredChunks.join('diff --git ') : '';
  } catch (error) {
    console.error('Failed to fetch PR diff:', error.message);
    process.exit(1);
  }

  if (!diff.trim()) {
    console.log('No changes found in diff. Exiting.');
    fs.writeFileSync('review_output.md', 'No code changes found to review.');
    return;
  }

  // 2. Read the Custom AI Rules (SKILL.md)
  let skillRules = '';
  try {
    skillRules = fs.readFileSync('.agents/skills/code-review/SKILL.md', 'utf-8');
  } catch (error) {
    console.warn('Warning: Could not find .agents/skills/code-review/SKILL.md. Continuing without custom rules.');
  }

  // 3. Prepare the Prompt
  const prompt = `
You are an expert Senior Staff Engineer performing a strict code review.
Please analyze the following GitHub Pull Request diff.

### Custom Project Rules:
${skillRules}

### PR Diff:
\`\`\`diff
${diff}
\`\`\`

Generate your review based ONLY on the rules and diff provided. Format the output in Markdown.
`;

  // 4. Call Gemini REST API with Retry and Fallback
  console.log('Sending diff to Gemini API...');
  
  async function callGemini(model, maxRetries = 3) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    let delay = 2000;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.1 }
          })
        });

        if (response.ok) {
          const data = await response.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return text;
          throw new Error('Unexpected API response format');
        }

        const errText = await response.text();
        if (response.status === 503 || response.status === 429 || response.status >= 500) {
          console.warn(`[Attempt ${i + 1}/${maxRetries}] ${model} returned ${response.status}. Retrying in ${delay}ms...`);
          if (i < maxRetries - 1) {
            await new Promise(r => setTimeout(r, delay));
            delay *= 2; // Exponential backoff
            continue;
          }
        }
        throw new Error(`API Error ${response.status}: ${errText}`);
      } catch (error) {
        if (i === maxRetries - 1) throw error;
        console.warn(`[Attempt ${i + 1}/${maxRetries}] Network error: ${error.message}. Retrying in ${delay}ms...`);
        await new Promise(r => setTimeout(r, delay));
        delay *= 2;
      }
    }
  }

  let output = null;
  try {
    output = await callGemini('gemini-2.5-flash');
  } catch (error) {
    console.error('Primary model (gemini-2.5-flash) failed after retries:', error.message);
    console.log('Attempting fallback to gemini-2.5-pro...');
    try {
      output = await callGemini('gemini-2.5-pro', 2);
    } catch (fallbackError) {
      console.error('Fallback model (gemini-2.5-pro) also failed:', fallbackError.message);
      const fallbackOutput = `<!-- gemini-review-comment -->
### 🚨 Gemini Reviewer encountered a critical API Error
Skipping automatic review for this PR.

<details>
<summary>View Error Details</summary>

\`\`\`text
${fallbackError.message}
\`\`\`
</details>
`;
      fs.writeFileSync('review_output.md', fallbackOutput);
      console.log('Saved fallback error comment to review_output.md. Bypassing CI failure so the PR is not blocked by a bot outage.');
      
      const dummyJson = `\`\`\`json\n{"P0_COUNT": 0, "P1_COUNT": 0, "P2_COUNT": 0, "APPROVED": true, "SUMMARY": "Skipped due to API error"}\n\`\`\``;
      fs.appendFileSync('review_output.md', '\n' + dummyJson);
      process.exit(0);
    }
  }

  output = `<!-- gemini-review-comment -->\n${output}`;

  fs.writeFileSync('review_output.md', output);
  console.log('Review generated successfully and saved to review_output.md.');

  // 5. Parse JSON block to enforce CI/CD gating
  const jsonMatch = output.match(/\`\`\`json\n([\s\S]*?)\n\`\`\`/);
  if (jsonMatch && jsonMatch[1]) {
    try {
      const reviewData = JSON.parse(jsonMatch[1]);
      console.log('\n--- Parsed CI/CD Output ---');
      console.log(JSON.stringify(reviewData, null, 2));
      
      if (reviewData.P0_COUNT > 0 || reviewData.APPROVED === false) {
        console.error(`\n🚨 PR REJECTED: Found ${reviewData.P0_COUNT} P0 violations! You must fix them before merging.`);
        process.exit(1);
      } else {
        console.log('\n✅ PR APPROVED: No P0 violations detected.');
      }
    } catch (e) {
      console.warn('\nWarning: Could not parse the JSON block from the review output.', e);
    }
  } else {
    console.warn('\nWarning: No structured JSON output block found in the AI review.');
  }
}

run();
