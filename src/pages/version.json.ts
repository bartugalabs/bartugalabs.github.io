import type { APIRoute } from 'astro';
import packageJson from '../../package.json';

export const prerender = true;

function shortCommit(): string {
  const sha = process.env.RELEASE_COMMIT || process.env.GITHUB_SHA;
  return sha ? sha.slice(0, 7) : 'local';
}

const buildTime = process.env.BUILD_TIME || new Date().toISOString();

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      {
        version: packageJson.version,
        commit: shortCommit(),
        buildTime,
      },
      null,
      2,
    ),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    },
  );
