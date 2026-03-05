import fs from 'node:fs/promises';

const NUMBERED_LIST_REGEX = /^\d+\.\s*@?(\w+)\s*$/;
const SIMPLE_LIST_REGEX = /^@?(\w+)\s*$/;

export function parseUserList(input: string): string[] {
  const lines = input.split('\n').map((line) => line.trim()).filter(Boolean);
  const usernames: string[] = [];

  for (const line of lines) {
    const numberedMatch = line.match(NUMBERED_LIST_REGEX);
    if (numberedMatch) {
      usernames.push(numberedMatch[1]);
      continue;
    }

    const simpleMatch = line.match(SIMPLE_LIST_REGEX);
    if (simpleMatch) {
      usernames.push(simpleMatch[1]);
    }
  }

  return [...new Set(usernames)];
}

export async function parseUserListFromFile(filePath: string): Promise<string[]> {
  const content = await fs.readFile(filePath, 'utf-8');
  return parseUserList(content);
}

export async function parseUserListFromStdin(): Promise<string[]> {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf-8');
    process.stdin.on('data', (chunk) => {
      data += chunk;
    });
    process.stdin.on('end', () => {
      resolve(parseUserList(data));
    });
  });
}

export function normalizeUsername(username: string): string {
  return username.replace(/^@/, '').trim().toLowerCase();
}

export function isValidUsername(username: string): boolean {
  const normalized = normalizeUsername(username);
  return /^[a-zA-Z0-9_]{1,15}$/.test(normalized);
}
