// Guarda-roupa: recorta o fundo das fotos das peças.
// Roda num "worker" para o app não travar enquanto pensa.
// Modelo: IS-Net (DIS, licença Apache 2.0), reduzido para uns 46 MB.
// A primeira vez baixa o modelo; depois ele fica guardado no aparelho.
importScripts("ort/ort.wasm.min.js");

const BASE = new URL("./", self.location).href;
ort.env.wasm.wasmPaths = BASE + "ort/";
// Com o site "isolado" (cabeçalhos no _headers) dá para usar vários núcleos do celular: bem mais rápido.
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1;

const VERSAO = "isnet-q-v1";
const PARTES = ["modelo/isnet-q.part0", "modelo/isnet-q.part1"];
const TAMANHO = 46360717;
const LADO = 1024;

let sessao = null;

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open("guarda-roupa-modelo", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("m");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function lerGuardado() {
  try {
    const d = await idb();
    return await new Promise((res) => {
      const q = d.transaction("m").objectStore("m").get(VERSAO);
      q.onsuccess = () => res(q.result || null);
      q.onerror = () => res(null);
    });
  } catch { return null; }
}
async function guardar(buf) {
  try {
    const d = await idb();
    const t = d.transaction("m", "readwrite");
    t.objectStore("m").clear();
    t.objectStore("m").put(buf, VERSAO);
  } catch {}
}

async function baixarModelo() {
  let recebido = 0;
  const pedacos = [];
  for (const p of PARTES) {
    const r = await fetch(BASE + p);
    if (!r.ok) throw new Error("Não consegui baixar o recortador (" + r.status + ")");
    const leitor = r.body.getReader();
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) break;
      pedacos.push(value);
      recebido += value.length;
      postMessage({ tipo: "progresso", fase: "baixando", feito: recebido, total: TAMANHO });
    }
  }
  const tudo = new Uint8Array(recebido);
  let o = 0;
  for (const c of pedacos) { tudo.set(c, o); o += c.length; }
  return tudo.buffer;
}

async function prepararSessao() {
  if (sessao) return sessao;
  let buf = await lerGuardado();
  if (!buf) {
    buf = await baixarModelo();
    await guardar(buf);
  }
  postMessage({ tipo: "progresso", fase: "preparando" });
  sessao = await ort.InferenceSession.create(new Uint8Array(buf), { executionProviders: ["wasm"] });
  return sessao;
}

onmessage = async (e) => {
  const { id, pixels } = e.data;
  try {
    if (e.data.tipo === "aquecer") { await prepararSessao(); postMessage({ id, tipo: "pronto" }); return; }
    const s = await prepararSessao();
    postMessage({ tipo: "progresso", fase: "recortando" });
    // RGBA 1024x1024 -> tensor 1x3x1024x1024, valores de -0.5 a 0.5
    const n = LADO * LADO;
    const x = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) {
      x[i] = pixels[i * 4] / 255 - 0.5;
      x[n + i] = pixels[i * 4 + 1] / 255 - 0.5;
      x[2 * n + i] = pixels[i * 4 + 2] / 255 - 0.5;
    }
    const entrada = new ort.Tensor("float32", x, [1, 3, LADO, LADO]);
    const saida = await s.run({ [s.inputNames[0]]: entrada });
    const m = saida[s.outputNames[0]].data;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) { const v = m[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
    const mascara = new Uint8ClampedArray(n);
    const k = hi > lo ? 1 / (hi - lo) : 0;
    for (let i = 0; i < n; i++) mascara[i] = Math.round(255 * (m[i] - lo) * k);
    postMessage({ id, tipo: "mascara", mascara }, [mascara.buffer]);
  } catch (err) {
    postMessage({ id, tipo: "erro", mensagem: String((err && err.message) || err) });
  }
};
