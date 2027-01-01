import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const warnOnly = process.argv.includes('--warn-only');
const composeFile = resolve(root, 'apps/api/docker-compose.yml');

const envTargets = [
  { name: 'API', dir: 'apps/api', generateJwt: true },
  { name: 'Web', dir: 'apps/web', generateJwt: false },
  { name: 'Mobile', dir: 'apps/mobile', generateJwt: false },
];

function run(cmd, args, options = {}) {
  return spawnSync(cmd, args, {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    ...options,
  });
}

function isDockerRunning() {
  const res = spawnSync('docker', ['info'], {
    cwd: root,
    stdio: 'ignore',
    shell: process.platform === 'win32',
  });
  return res.status === 0;
}

function isPostgresRunning() {
  const res = spawnSync(
    'docker',
    ['compose', '-f', composeFile, 'ps', '--status', 'running', '--services'],
    {
      cwd: root,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    },
  );
  if (res.status !== 0) return false;
  return res.stdout.includes('servicio-db');
}

function ensureDependencies() {
  const hasNodeModules = existsSync(resolve(root, 'node_modules'));
  if (!hasNodeModules) {
    console.log('\n[start:dev] No se encontró node_modules. Instalando dependencias...');
    const res = run('pnpm', ['install', '--frozen-lockfile']);
    if (res.status !== 0) {
      console.error('\n[start:dev] Falló la instalación de dependencias.');
      process.exit(res.status ?? 1);
    }
  }
}

function ensureEnvFiles() {
  for (const target of envTargets) {
    const envPath = resolve(root, target.dir, '.env');
    const templatePath = resolve(root, target.dir, '.env.template');

    if (existsSync(envPath)) continue;
    if (!existsSync(templatePath)) {
      console.warn(`[start:dev] No se encontró ${target.dir}/.env.template`);
      continue;
    }

    let content = readFileSync(templatePath, 'utf8');
    if (target.generateJwt && /^JWT_SECRET=\s*$/m.test(content)) {
      const secret = randomBytes(32).toString('hex');
      content = content.replace(/^JWT_SECRET=\s*$/m, `JWT_SECRET=${secret}`);
    }

    writeFileSync(envPath, content, 'utf8');
    console.log(`[start:dev] Creado ${target.dir}/.env desde .env.template`);
  }
}

function startDatabase() {
  if (!isDockerRunning()) {
    console.error('\n[start:dev] Docker Desktop no está abierto o no está instalado.');
    console.error('Abre Docker Desktop, espera a que esté listo y vuelve a ejecutar: pnpm start:dev\n');
    process.exit(1);
  }

  console.log('\n[start:dev] Iniciando contenedor de PostgreSQL...');
  const res = run('docker', ['compose', '-f', composeFile, 'up', '-d', '--wait', '--wait-timeout', '60']);
  if (res.status !== 0) {
    console.error('\n[start:dev] No se pudo iniciar o esperar a que PostgreSQL esté listo.');
    process.exit(res.status ?? 1);
  }

  console.log('\n[start:dev] Generando cliente de Prisma...');
  const gen = run('pnpm', ['--filter', 'reportes-backend', 'exec', 'prisma', 'generate']);
  if (gen.status !== 0) {
    console.error('\n[start:dev] No se pudo generar el cliente de Prisma.');
    process.exit(gen.status ?? 1);
  }

  console.log('\n[start:dev] Aplicando migraciones de Prisma...');
  const mig = run('pnpm', ['--filter', 'reportes-backend', 'exec', 'prisma', 'migrate', 'deploy']);
  if (mig.status !== 0) {
    console.error('\n[start:dev] No se pudieron aplicar las migraciones (¿ya terminó de arrancar Postgres?).');
    process.exit(mig.status ?? 1);
  }

  console.log('\n[start:dev] Ejecutando seed de la base de datos...');
  const seed = run('pnpm', ['--filter', 'reportes-backend', 'exec', 'prisma', 'db', 'seed']);
  if (seed.status !== 0) {
    console.warn('\n[start:dev] Aviso: el seed falló (continuando de todas formas).');
  }
}

function warnIfDatabaseDown() {
  if (!isDockerRunning()) {
    console.warn('\n[dev] Aviso: Docker Desktop no está abierto. La API no podrá conectarse a PostgreSQL.');
    console.warn('[dev] Si quieres iniciarlo automáticamente, usa: pnpm start:dev\n');
    return;
  }

  if (!isPostgresRunning()) {
    console.warn('\n[dev] Aviso: El contenedor de PostgreSQL (reportes-postgres) no está encendido.');
    console.warn('[dev] Para encenderlo automáticamente, usa: pnpm start:dev\n');
  }
}

function startTurbo() {
  console.log('\n[dev] Iniciando API, Web y Mobile con Turbo...\n');
  const child = spawn('pnpm', ['exec', 'turbo', 'run', 'dev', '--env-mode=loose'], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      NUXT_TELEMETRY_DISABLED: '1',
      ...process.env,
    },
  });

  child.on('exit', (code) => {
    process.exit(code ?? 0);
  });
}

if (warnOnly) {
  warnIfDatabaseDown();
} else {
  ensureDependencies();
  ensureEnvFiles();
  startDatabase();
}

startTurbo();
