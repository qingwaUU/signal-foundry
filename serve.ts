import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const routes = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/station.css', ['station.css', 'text/css']],
  ['/station.js', ['station.js', 'text/javascript']],
]);
const port = Number(process.env.PORT ?? 8080);
createServer(async (request, response) => {
  const route = routes.get(request.url?.split('?')[0] ?? '');
  if (!route) {
    response.writeHead(404).end();
    return;
  }
  const [file, type] = route;
  try {
    const body = await readFile(new URL('./game/' + file, import.meta.url));
    response.writeHead(200, {
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'no-store',
    }).end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error(error);
    response.writeHead(500).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`));
