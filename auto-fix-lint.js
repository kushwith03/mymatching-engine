import fs from 'fs';
import { execSync } from 'child_process';

console.log('Running eslint...');
try {
  execSync('npx eslint src --ext .ts --format json -o lint-report.json');
} catch (e) {
  // Eslint returns non-zero if there are warnings/errors, that's fine.
}

const report = JSON.parse(fs.readFileSync('lint-report.json', 'utf8'));

// Track modifications per file to adjust line numbers
for (const fileResult of report) {
  const filePath = fileResult.filePath;
  const messages = fileResult.messages.filter(m => 
    m.ruleId === '@typescript-eslint/no-explicit-any' || 
    m.ruleId === '@typescript-eslint/no-unused-vars'
  );

  if (messages.length === 0) continue;

  let fileLines = fs.readFileSync(filePath, 'utf8').split('\n');
  
  // Sort messages by line number descending so we don't mess up line numbers as we insert
  messages.sort((a, b) => b.line - a.line);
  
  // To avoid duplicate disable comments on the same line if multiple errors occur
  const disabledLines = new Set();

  for (const msg of messages) {
    const lineIndex = msg.line - 1;
    if (disabledLines.has(lineIndex)) continue;

    // Check if there's already an eslint-disable line here
    if (lineIndex > 0 && fileLines[lineIndex - 1].includes('eslint-disable-next-line')) {
       // Append the rule to existing disable
       if (!fileLines[lineIndex - 1].includes(msg.ruleId)) {
          fileLines[lineIndex - 1] += `, ${msg.ruleId}`;
       }
       continue;
    }

    const indentationMatch = fileLines[lineIndex].match(/^(\s*)/);
    const indentation = indentationMatch ? indentationMatch[1] : '';
    
    fileLines.splice(lineIndex, 0, `${indentation}// eslint-disable-next-line ${msg.ruleId}`);
    disabledLines.add(lineIndex);
  }

  fs.writeFileSync(filePath, fileLines.join('\n'));
}

console.log('Finished auto-inserting eslint ignores.');
