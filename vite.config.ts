import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

interface StoredSubmission {
  submissionRef?: string;
  courseSlug?: string;
  student?: { indexNumber?: string };
}

function localExamApiPlugin(): Plugin {
  const dataDir = path.resolve(process.cwd(), 'data');
  const submissionsFile = path.join(dataDir, 'submissions.json');
  const configFile = path.join(dataDir, 'config.json');

  const readJson = <T,>(file: string, fallback: T): T => {
    try {
      if (!fs.existsSync(file)) return fallback;
      return JSON.parse(fs.readFileSync(file, 'utf-8')) as T;
    } catch {
      return fallback;
    }
  };

  const writeJson = (file: string, value: unknown) => {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf-8');
  };

  const readBody = (req: NodeJS.ReadableStream): Promise<string> =>
    new Promise((resolve) => {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => resolve(body));
    });

  return {
    name: 'ksb-local-exam-api',
    configureServer(server) {
      server.middlewares.use('/api/submissions', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        const url = new URL(req.url ?? '/', 'http://localhost');

        if (req.method === 'GET') {
          const all = readJson<StoredSubmission[]>(submissionsFile, []);
          const indexFilter = url.searchParams.get('indexNumber')?.trim().toUpperCase();
          const courseFilter = url.searchParams.get('courseSlug')?.trim();
          const refFilter = url.searchParams.get('ref')?.trim().toUpperCase();

          const filtered = all.filter((item) => {
            if (indexFilter && item.student?.indexNumber?.trim().toUpperCase() !== indexFilter) {
              return false;
            }
            if (courseFilter && item.courseSlug !== courseFilter) {
              return false;
            }
            if (refFilter && item.submissionRef?.trim().toUpperCase() !== refFilter) {
              return false;
            }
            return true;
          });

          res.statusCode = 200;
          res.end(JSON.stringify(filtered));
          return;
        }

        if (req.method === 'POST') {
          try {
            const incoming = JSON.parse(await readBody(req)) as StoredSubmission;
            if (!incoming || !incoming.submissionRef) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Invalid submission payload' }));
              return;
            }
            const list = readJson<StoredSubmission[]>(submissionsFile, []);
            const exists = list.some((item) => item.submissionRef === incoming.submissionRef);
            if (!exists) {
              list.unshift(incoming);
              writeJson(submissionsFile, list);
            }
            res.statusCode = 201;
            res.end(JSON.stringify({ ok: true, submissionRef: incoming.submissionRef }));
          } catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Malformed JSON' }));
          }
          return;
        }

        if (req.method === 'DELETE') {
          const indexFilter = url.searchParams.get('indexNumber')?.trim().toUpperCase();
          const courseFilter = url.searchParams.get('courseSlug')?.trim();

          if (indexFilter && courseFilter) {
            const list = readJson<StoredSubmission[]>(submissionsFile, []);
            const remaining = list.filter(
              (item) =>
                !(
                  item.courseSlug === courseFilter &&
                  item.student?.indexNumber?.trim().toUpperCase() === indexFilter
                ),
            );
            writeJson(submissionsFile, remaining);
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, removed: list.length - remaining.length }));
            return;
          }

          writeJson(submissionsFile, []);
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true }));
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ error: 'Method not allowed' }));
      });

      server.middlewares.use('/api/config', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');

        if (req.method === 'GET') {
          res.statusCode = 200;
          res.end(JSON.stringify(readJson<Record<string, unknown>>(configFile, {})));
          return;
        }

        if (req.method === 'PUT' || req.method === 'POST') {
          try {
            const incoming = JSON.parse(await readBody(req)) as Record<string, unknown>;
            if (!incoming || typeof incoming !== 'object') {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Invalid config payload' }));
              return;
            }
            writeJson(configFile, incoming);
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true }));
          } catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Malformed JSON' }));
          }
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ error: 'Method not allowed' }));
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localExamApiPlugin()],
  build: {
    target: 'esnext',
  },
});
