import { execSync } from 'child_process';
import { rmSync } from 'fs';

process.env.NODE_ENV = 'production';
process.env.NODE_OPTIONS = '--max-old-space-size=4096';

console.log('Nuking old build files...');
rmSync('dist', { recursive: true, force: true });

console.log('Building client...');
execSync('npx vite build', { stdio: 'inherit', env: process.env });

console.log('Building server bundle...');
execSync('npx vite build --ssr src/server/entry.ts', { stdio: 'inherit', env: process.env });

console.log('Build Complete!');