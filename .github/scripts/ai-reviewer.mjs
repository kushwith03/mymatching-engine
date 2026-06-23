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
    diff = execSync(`gh pr diff ${prNumber}`, { encoding: 'utf-8' });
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

  // 3. Read Graphify Architectural Context
  let graphContext = '';
  try {
    graphContext = fs.readFileSync('graphify-out/graph.json', 'utf-8');
  } catch (error) {
    console.warn('Warning: Could not find graphify-out/graph.json. Continuing without architecture context.');
  }

  // 4. Prepare the Prompt
  const prompt = `
You are an expert Senior Staff Engineer performing a strict code review.
Please analyze the following GitHub Pull Request diff.

### Custom Project Rules:
${skillRules}

### Architectural Graph Context (graphify):
\`\`\`json
${graphContext}
\`\`\`

### PR Diff:
\`\`\`diff
${diff}
\`\`\`

Generate your review based ONLY on the rules and diff provided. Format the output in Markdown.
`;

  // 5. Call Gemini REST API directly
  console.log('Sending diff and context to Gemini API...');
  
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0.1
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Gemini API Error:', response.status, errText);
      process.exit(1);
    }

    const data = await response.json();
    const output = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!output) {
      console.error('Unexpected API response format:', JSON.stringify(data));
      process.exit(1);
    }

    fs.writeFileSync('review_output.md', output);
    console.log('Review generated successfully and saved to review_output.md.');

    // 6. Parse JSON block to enforce CI/CD gating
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

  } catch (error) {
    console.error('Failed to generate review:', error.message);
    process.exit(1);
  }
}

run();
