import { afterEach, describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { SatPortal } from '../src/SatPortal';
import { TipoAutenticacion } from '../src/types';

const CERTS_DIR = resolve(__dirname, '../../../files/certificados');
const CER_PEM = resolve(CERTS_DIR, 'LAN7008173R5.cer.pem');
const KEY_PEM = resolve(CERTS_DIR, 'LAN7008173R5.key.pem');

describe('SatPortal', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('puede instanciarse con configuracion por defecto', () => {
    const portal = new SatPortal();
    expect(portal).toBeInstanceOf(SatPortal);
  });

  it('puede instanciarse con configuracion personalizada', () => {
    const portal = new SatPortal({
      timeout: 60_000,
      userAgent: 'TestAgent/1.0',
      baseUrl: 'https://test.example.com',
    });
    expect(portal).toBeInstanceOf(SatPortal);
  });

  it('lanza error si la sesion no esta activa', async () => {
    const portal = new SatPortal();
    const sesionInactiva = {
      cookies: {},
      rfc: 'AAA010101AAA',
      authenticated: false,
    };

    await expect(
      portal.consultarCfdis(sesionInactiva, {
        fechaInicio: '2024-01-01',
        fechaFin: '2024-01-31',
      })
    ).rejects.toThrow('no esta activa');
  });

  it('lanza error si la sesion ha expirado', async () => {
    const portal = new SatPortal();
    const sesionExpirada = {
      cookies: {},
      rfc: 'AAA010101AAA',
      authenticated: true,
      expiresAt: new Date(Date.now() - 1000),
    };

    await expect(
      portal.consultarCfdis(sesionExpirada, {
        fechaInicio: '2024-01-01',
        fechaFin: '2024-01-31',
      })
    ).rejects.toThrow('expirado');
  });

  it('exporta TipoAutenticacion con los valores correctos', () => {
    expect(TipoAutenticacion.FIEL).toBe('fiel');
    expect(TipoAutenticacion.CIEC).toBe('ciec');
  });

  it('el login con FIEL lanza un error antes de conectarse', async () => {
    // Anota a donde iba cada peticion y si llevaba la llave privada.
    const peticiones: { url: string; llevaLaLlave: boolean }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
      peticiones.push({
        url,
        llevaLaLlave: String(init.body).includes('PRIVATE'),
      });
      return new Response('', { status: 200 });
    });
    // `.invalid` nunca resuelve (RFC 2606): aunque el doble de `fetch`
    // fallara, la llave de prueba no saldria de la maquina.
    const portal = new SatPortal({ baseUrl: 'https://sat.invalid' });

    const resultado = await portal
      .login({
        tipo: TipoAutenticacion.FIEL,
        certificatePem: readFileSync(CER_PEM, 'ascii'),
        privateKeyPem: readFileSync(KEY_PEM, 'ascii'),
        password: '',
      })
      .then(
        () => 'inicio sesion',
        (error: Error) => error.message
      );

    expect(peticiones).toEqual([]);
    expect(resultado).toContain('FIEL no esta disponible');
  });
});
