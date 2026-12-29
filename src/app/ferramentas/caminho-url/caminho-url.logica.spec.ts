import {
  analisar,
  Analise,
  caminhoDoDiagnostico,
  Certeza,
  DiagnosticoDaApi,
  lerDiagnostico,
  lerSaida,
  lerUrl,
  montarComando,
  recusaDaApi,
} from './caminho-url.logica';

const DNS_WINDOWS = `Servidor:  UnKnown
Address:  fe80::1

Nome:    e1234.dscb.akamaiedge.net
Addresses:  2001:db8::1
\t  192.0.2.10
\t  192.0.2.11
Aliases:  api.example.com
\t  api.example.com.edgekey.net

`;
const DUAS_PASSAGENS = `HTTP/1.1 200 OK
request-context: appId=cid-v1:00000000-0000-0000-0000-000000000000
Server-Timing: edge; dur=1
Server-Timing: origin; dur=24
Server-Timing: cdn-cache; desc=MISS
Server-Timing: edge; dur=191
Server-Timing: origin; dur=144
Server-Timing: ak_p; desc="1_2_3";dur=1
Akamai-GRN: 0.abc.123.def

{"result":true}
TEMPOS dns=0.006 tcp=0.020 tls=0.064 resposta=0.413 total=0.414 ip=192.0.2.10
`;

const DA_API: DiagnosticoDaApi = {
  url: 'https://www.example.com/pagina',
  consultadoEm: '2026-12-28T18:00:00.000Z',
  nomes: ['www.example.com', 'www.example.com.edgekey.net'],
  ips: ['192.0.2.10'],
  nomeInexistente: false,
  respostas: [],
  tempos: { dns: 6, tcp: null, tls: null, resposta: null, total: null, ip: null },
  certificado: null,
  erro: null,
};
const lerApi = (dados: Partial<DiagnosticoDaApi>) =>
  analisar(lerDiagnostico({ ...DA_API, ...dados }));

function ler(texto: string): Analise {
  return analisar(lerSaida(texto)!);
}
const certezas = (analise: Analise): Certeza[] => analise.etapas.map(({ certeza }) => certeza);
const comando = (url: string, corpo = false) => montarComando(lerUrl(url), 'unix', corpo);

describe('caminho-url.logica', () => {
  it('completa o protocolo e retira o que vem depois do #', () => {
    expect(lerUrl(' example.com/a?b=1&c=2#d ')).toEqual({
      tipo: 'url',
      url: 'https://example.com/a?b=1&c=2',
      host: 'example.com',
      ehIp: false,
    });
    expect(lerUrl(' ')).toEqual({ tipo: 'vazio' });
  });

  it.each(['ftp://example.com', 'https://fulano:senha@example.com', 'https://', "https://a'b.com"])(
    'recusa %s',
    (url) => expect(lerUrl(url).tipo).toBe('erro'),
  );

  it('monta comandos sem deixar a URL escapar das aspas', () => {
    expect(comando("example.com/'; rm -rf x; '")).toContain(
      "'https://example.com/%27;%20rm%20-rf%20x;%20%27'",
    );
    expect(comando('example.com')).toContain("nslookup 'example.com'\ncurl -gsSL");
    expect(comando('example.com', true)).toContain(' -i ');
    expect(comando('http://192.0.2.1')).not.toContain('nslookup');
    const windows = montarComando(lerUrl('example.com'), 'powershell', false);
    expect(windows).toContain('curl.exe');
    expect(windows).toContain('-o NUL');
    expect(comando('')).toBe('');
  });

  it('lê o DNS do Windows sem confundir o servidor de DNS com o destino', () => {
    expect(lerSaida(DNS_WINDOWS)).toMatchObject({
      nomes: ['api.example.com', 'api.example.com.edgekey.net', 'e1234.dscb.akamaiedge.net'],
      ips: ['2001:db8::1', '192.0.2.10', '192.0.2.11'],
    });
  });

  it('lê o DNS do Linux, do macOS e do dig', () => {
    const esperado = {
      nomes: ['www.example.com', 'www.example.com.edgekey.net'],
      ips: ['192.0.2.10', '2001:db8::1'],
    };
    expect(
      lerSaida(`Server:\t\t127.0.0.53
Address:\t127.0.0.53#53

Non-authoritative answer:
www.example.com\tcanonical name = www.example.com.edgekey.net.
Name:\twww.example.com.edgekey.net
Address: 192.0.2.10
Name:\twww.example.com.edgekey.net
Address: 2001:db8::1`),
    ).toMatchObject(esperado);
    expect(
      lerSaida(`www.example.com. 300 IN CNAME www.example.com.edgekey.net.
www.example.com.edgekey.net. 20 IN A 192.0.2.10
www.example.com.edgekey.net. 20 IN AAAA 2001:db8::1`),
    ).toMatchObject(esperado);
  });

  it('reconhece a Akamai, a segunda passagem e a aplicação', () => {
    const analise = ler(DNS_WINDOWS + DUAS_PASSAGENS);
    expect(certezas(analise)).toEqual(['confirmado', 'confirmado', 'sem-evidencia', 'confirmado']);
    expect(analise.etapas[1].pistas.join()).toContain('2 vezes');
    expect(analise.etapas[3].pistas.join()).toContain('144 ms');
    expect(analise.diagnostico.tom).toBe('success');
    expect(analise.detalhes.map(({ valor }) => valor)).toEqual([
      '200',
      '192.0.2.10',
      'DNS 6 ms, conexão 20 ms, TLS 64 ms, início da resposta 413 ms, total 414 ms',
      '24 ms, 144 ms',
      '0.abc.123.def',
    ]);
  });

  it('confirma a Sensedia só pelo texto de erro dela', () => {
    const texto =
      'Client Id in the request, identified by HEADER client_id, is invalid. Check docs.sensedia.com';
    const erro = ler(`HTTP/2 401\nserver: nginx\n\n${texto}`);
    expect(certezas(erro)).toEqual([
      'sem-evidencia',
      'sem-evidencia',
      'confirmado',
      'sem-evidencia',
    ]);
    expect(erro.diagnostico.texto).toContain('Sensedia está no ar');
    expect(ler(`HTTP/2 200\n\n${texto}`).etapas[2].certeza).toBe('sem-evidencia');
    expect(ler('HTTP/2 200\nx-gateway: sensedia\n').etapas[2].certeza).toBe('provavel');
    expect(ler('HTTP/2 200\nlink: <https://a.sensedia.com>\n').etapas[2].certeza).toBe(
      'sem-evidencia',
    );
  });

  it('diferencia o erro da Akamai, o da aplicação e o de autor desconhecido', () => {
    const akamai = ler(
      'HTTP/1.1 503 Service Unavailable\nServer: AkamaiGHost\n\nReference&#32;&#35;6&#46;abc&#46;123',
    );
    expect(akamai.diagnostico.texto).toContain('A Akamai respondeu com um erro dela');
    expect(akamai.etapas[3].certeza).toBe('sem-evidencia');
    expect(ler('HTTP/1.1 403 Forbidden\nServer: AkamaiGHost\n').diagnostico.texto).toContain(
      'recusou',
    );
    expect(ler('HTTP/1.1 500 Erro\nrequest-context: appId=cid-v1:0\n').diagnostico.texto).toContain(
      'veio da aplicação',
    );
    expect(ler('HTTP/1.1 502 Bad Gateway\nServer: nginx\n').diagnostico.texto).toContain(
      'Não dá para afirmar',
    );
  });

  it('não dá o servidor como alcançado quando a resposta veio do cache', () => {
    const analise = ler('HTTP/2 200\nserver: nginx\nserver-timing: cdn-cache; desc=HIT\n');
    expect(analise.etapas[3]).toMatchObject({ certeza: 'sem-evidencia' });
  });

  it('explica as falhas de DNS e de conexão', () => {
    const semDominio = ler("** server can't find x.example.com: NXDOMAIN");
    expect(semDominio.etapas[0].certeza).toBe('falhou');
    expect(semDominio.diagnostico.tom).toBe('error');
    const semResposta = ler(`${DNS_WINDOWS}curl: (28) Connection timed out after 30000 ms`);
    expect(semResposta.diagnostico.texto).toContain('O DNS aponta para a Akamai');
    expect(ler(DNS_WINDOWS).diagnostico.tom).toBe('warning');
  });

  it('usa a última resposta e ignora a do proxy da rede', () => {
    const coleta = lerSaida(`HTTP/1.1 200 Connection established

HTTP/1.1 301 Moved
Location: https://www.example.com/

HTTP/2 200
server: nginx
`)!;
    expect(coleta.respostas.map(({ status }) => status)).toEqual([301, 200]);
    expect(analisar(coleta).detalhes[1].valor).toBe('301 → https://www.example.com/');
  });

  it('envia à API o endereço sem a query e o fragmento', () => {
    expect(caminhoDoDiagnostico('https://example.com/a b?token=segredo#x')).toBe(
      'diagnostico-url?url=https%3A%2F%2Fexample.com%2Fa%20b',
    );
  });

  it('recusa antes da rede só o que a API nunca aceita', () => {
    expect(recusaDaApi(lerUrl('https://example.com:8443/'))).toContain('80 e 443');
    expect(recusaDaApi(lerUrl(`https://example.com/${'a'.repeat(2100)}`))).toContain('2048');
    expect(recusaDaApi(lerUrl(`https://example.com/?a=${'a'.repeat(2100)}`))).toBe('');
    expect(recusaDaApi(lerUrl('http://example.com:443/'))).toBe('');
    expect(recusaDaApi(lerUrl(''))).toBe('');
  });

  it('analisa a resposta da API com as mesmas regras do terminal', () => {
    const analise = lerApi({
      respostas: [
        {
          status: 503,
          cabecalhos: [
            ['server-timing', 'edge; dur=1'],
            ['server-timing', 'origin; dur=24'],
          ],
          assinaturas: ['akamai-referencia'],
        },
      ],
      tempos: { dns: 6, tcp: 20, tls: 64, resposta: 413, total: 414, ip: '192.0.2.10' },
      certificado: { emissor: 'Example CA', validoAte: '2027-03-01T12:00:00.000Z' },
    });
    expect(certezas(analise)).toEqual([
      'confirmado',
      'confirmado',
      'sem-evidencia',
      'sem-evidencia',
    ]);
    expect(analise.diagnostico.texto).toContain('A Akamai respondeu com um erro dela');
    const detalhes = Object.fromEntries(
      analise.detalhes.map(({ rotulo, valor }) => [rotulo, valor]),
    );
    expect(detalhes).toMatchObject({
      'URL consultada': 'https://www.example.com/pagina',
      'IP que respondeu': '192.0.2.10',
      'Tempo acumulado até cada fase':
        'DNS 6 ms, conexão 20 ms, TLS 64 ms, início da resposta 413 ms, total 414 ms',
      'Emissor do certificado': 'Example CA',
      'Certificado válido até': '01/03/2027',
    });
    const sensedia = lerApi({
      respostas: [{ status: 401, cabecalhos: [], assinaturas: ['sensedia-chave-invalida'] }],
    });
    expect(sensedia.etapas[2].certeza).toBe('confirmado');
  });

  it('explica as falhas informadas pela API', () => {
    const texto = (fase: 'dns' | 'tcp' | 'tls' | 'resposta', codigo: string) =>
      lerApi({ erro: { fase, codigo } }).diagnostico.texto;
    expect(texto('tcp', 'ETIMEDOUT')).toContain('entre o servidor da API e ela');
    expect(texto('tcp', 'ECONNREFUSED')).toContain('recusada');
    expect(texto('tls', 'ECONNRESET')).toContain('(TLS) falhou');
    expect(texto('resposta', 'ETIMEDOUT')).toContain('não veio a tempo');
    // O certificado foi lido: a conexão chegou.
    expect(texto('tls', 'CERT_HAS_EXPIRED')).toBe(
      'O certificado do site está vencido. Código: CERT_HAS_EXPIRED.',
    );
    expect(texto('dns', 'ETIMEDOUT')).toContain('não respondeu a tempo');
    const semDominio = lerApi({
      nomes: ['x.example.com'],
      ips: [],
      nomeInexistente: true,
      erro: { fase: 'dns', codigo: 'ENOTFOUND' },
    });
    expect(semDominio.etapas[0].certeza).toBe('falhou');
    expect(semDominio.diagnostico.texto).toContain('use o seu terminal');
    const bloqueado = lerApi({
      respostas: [{ status: 302, cabecalhos: [['location', 'http://10.0.0.1/']], assinaturas: [] }],
      erro: { fase: 'dns', codigo: 'DESTINO_NAO_PERMITIDO' },
    });
    expect(bloqueado.diagnostico).toMatchObject({ tom: 'error' });
    expect(bloqueado.diagnostico.texto).toContain('redirecionamento');
  });

  it('não inventa resultado com um texto qualquer', () => {
    expect(lerSaida('bom dia\nserver: nginx')).toBeNull();
    expect(lerSaida('')).toBeNull();
  });
});
