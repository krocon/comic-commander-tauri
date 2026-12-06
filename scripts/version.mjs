#!/usr/bin/env node
// Version: one source of truth (design 012, taken over from files-and-folders-tauri design 017 E3).
//
//   package.json            "version"            ← the source
//   src-tauri/tauri.conf.json "version": "../package.json"  (Tauri reads package.json)
//   src-tauri/Cargo.toml    [package] version    ← kept in sync by this script
//   src-tauri/server/Cargo.toml  [package] version  ← the server crate (design 016), kept in sync
//   src-tauri/Cargo.lock    our package entries  ← kept in sync by this script
//
//   node scripts/version.mjs check        exit 1 if anything differs
//   node scripts/version.mjs set 0.2.0    writes package.json, Cargo.toml, Cargo.lock
//
// No tags, no commits – that stays a manual, approved step (docs/release.md).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CRATE = 'comic-commander-tauri';
/** The windowless server for a NAS (design 016): a second crate in the same workspace and lock file. */
export const SERVER_CRATE = 'comic-commander-server';
export const TAURI_VERSION_REF = '../package.json';

const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

export function isSemver(v) {
  return typeof v === 'string' && SEMVER.test(v);
}

/** `version` of the `[package]` table (not of a dependency). */
export function cargoTomlVersion(toml) {
  const pkg = /^\[package\]\s*$([\s\S]*?)(?=^\[|$(?![\s\S]))/m.exec(toml);
  const m = pkg && /^version\s*=\s*"([^"]*)"/m.exec(pkg[1]);
  return m ? m[1] : null;
}

export function setCargoTomlVersion(toml, version) {
  return toml.replace(/^(\[package\]\s*$[\s\S]*?^version\s*=\s*")[^"]*(")/m, `$1${version}$2`);
}

const lockEntry = (name) =>
  new RegExp(`(\\[\\[package\\]\\]\\s*\\nname = "${name}"\\s*\\nversion = ")([^"]*)(")`);

export function cargoLockVersion(lock, name = CRATE) {
  const m = lockEntry(name).exec(lock);
  return m ? m[2] : null;
}

export function setCargoLockVersion(lock, version, name = CRATE) {
  return lock.replace(lockEntry(name), `$1${version}$3`);
}

/** Problems as readable lines; empty = consistent. `serverToml` = the server crate's manifest, if there is one. */
export function checkVersions({ pkg, tauriConf, cargoToml, cargoLock, serverToml = null }) {
  const problems = [];
  const v = pkg.version;
  if (!isSemver(v)) problems.push(`package.json: "${v}" is not a semantic version`);
  if (tauriConf.version !== TAURI_VERSION_REF && tauriConf.version !== v) {
    problems.push(
      `tauri.conf.json: version "${tauriConf.version}" – expected "${TAURI_VERSION_REF}" (or "${v}")`,
    );
  }
  const ct = cargoTomlVersion(cargoToml);
  if (ct !== v) problems.push(`Cargo.toml: version "${ct}" ≠ package.json "${v}"`);
  if (serverToml !== null) {
    const st = cargoTomlVersion(serverToml);
    if (st !== v) problems.push(`server/Cargo.toml: version "${st}" ≠ package.json "${v}"`);
  }
  if (cargoLock !== null) {
    const crates = serverToml === null ? [CRATE] : [CRATE, SERVER_CRATE];
    for (const name of crates) {
      const cl = cargoLockVersion(cargoLock, name);
      if (cl !== v) problems.push(`Cargo.lock: ${name} "${cl}" ≠ package.json "${v}"`);
    }
  }
  return problems;
}

function paths(root) {
  return {
    pkg: join(root, 'package.json'),
    tauriConf: join(root, 'src-tauri', 'tauri.conf.json'),
    cargoToml: join(root, 'src-tauri', 'Cargo.toml'),
    cargoLock: join(root, 'src-tauri', 'Cargo.lock'),
    serverToml: join(root, 'src-tauri', 'server', 'Cargo.toml'),
  };
}

function readOptional(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

export function readAll(root = ROOT) {
  const p = paths(root);
  return {
    pkg: JSON.parse(readFileSync(p.pkg, 'utf8')),
    tauriConf: JSON.parse(readFileSync(p.tauriConf, 'utf8')),
    cargoToml: readFileSync(p.cargoToml, 'utf8'),
    // no lock file yet – nothing to compare
    cargoLock: readOptional(p.cargoLock),
    serverToml: readOptional(p.serverToml),
  };
}

export function setVersion(version, root = ROOT) {
  if (!isSemver(version)) throw new Error(`"${version}" is not a semantic version`);
  const p = paths(root);
  const all = readAll(root);
  const pkgText = readFileSync(p.pkg, 'utf8');
  writeFileSync(p.pkg, pkgText.replace(/("version"\s*:\s*")[^"]*(")/, `$1${version}$2`));
  writeFileSync(p.cargoToml, setCargoTomlVersion(all.cargoToml, version));
  if (all.serverToml !== null) {
    writeFileSync(p.serverToml, setCargoTomlVersion(all.serverToml, version));
  }
  if (all.cargoLock !== null) {
    let lock = setCargoLockVersion(all.cargoLock, version);
    if (all.serverToml !== null) lock = setCargoLockVersion(lock, version, SERVER_CRATE);
    writeFileSync(p.cargoLock, lock);
  }
}

function main(argv) {
  const [cmd, arg] = argv;
  if (cmd === 'check' || cmd === undefined) {
    const problems = checkVersions(readAll());
    if (problems.length) {
      console.error('Version mismatch:\n  ' + problems.join('\n  '));
      console.error('Fix: node scripts/version.mjs set <version>');
      return 1;
    }
    console.log(
      `version ${readAll().pkg.version} – package.json, tauri.conf.json, Cargo.toml (app + server), Cargo.lock agree`,
    );
    return 0;
  }
  if (cmd === 'set' && arg) {
    setVersion(arg);
    console.log(
      `version set to ${arg} (package.json, Cargo.toml of app and server, Cargo.lock); tauri.conf.json follows package.json`,
    );
    return 0;
  }
  console.error('usage: node scripts/version.mjs check | set <x.y.z>');
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main(process.argv.slice(2));
}
