import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('\nStarting XLNC Prime Developers Website...\n');

const server = spawn('npm', ['start'], {
  cwd: path.join(__dirname, 'server'),
  stdio: 'inherit',
  shell: true,
});

const client = spawn('npm', ['run', 'dev', '--', '--open'], {
  cwd: path.join(__dirname, 'client'),
  stdio: 'inherit',
  shell: true,
});

const stop = () => {
  server.kill();
  client.kill();
  process.exit();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);