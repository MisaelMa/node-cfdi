import { afterEach, describe, expect, it, vi } from 'vitest';
import childProcess from 'child_process';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import * as key from '../src/key';

const CERTS_DIR = resolve(__dirname, '../../../files/certificados');
const CSD_KEY = resolve(CERTS_DIR, 'LAN7008173R5.key');
const CSD_KEY_PEM = resolve(CERTS_DIR, 'LAN7008173R5.key.pem');
const KEY_PASSWORD = '12345678a';

/** Programa y argumentos de una llamada a child_process, sin sus opciones. */
const lineaDeComandos = ([programa, argumentos]: unknown[]): string =>
  [programa, ...(Array.isArray(argumentos) ? argumentos : [])].join(' ');

describe('key (modulo deprecado)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getPem', () => {
    it('no le pasa la contrasena a otro programa', () => {
      // Lo que va en la linea de comandos de otro programa lo puede leer
      // cualquier usuario de la maquina con `ps`.
      const lanzadores = [
        vi.spyOn(childProcess, 'spawn'),
        vi.spyOn(childProcess, 'spawnSync'),
        vi.spyOn(childProcess, 'exec'),
        vi.spyOn(childProcess, 'execSync'),
        vi.spyOn(childProcess, 'execFile'),
        vi.spyOn(childProcess, 'execFileSync'),
      ];

      key.setFile(CSD_KEY, KEY_PASSWORD);
      const pem = key.getPem();

      const ordenes = lanzadores.flatMap(lanzador =>
        (lanzador.mock.calls as unknown[][]).map(lineaDeComandos)
      );
      expect(ordenes.filter(orden => orden.includes(KEY_PASSWORD))).toEqual([]);

      // El PEM es el mismo que daba `openssl pkcs8`, sin el salto final.
      const esperado = readFileSync(CSD_KEY_PEM, 'ascii').replace(/\r?\n$/, '');
      expect(pem).toBe(esperado);
    });
  });
});
