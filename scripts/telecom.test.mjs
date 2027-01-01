import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { measureLatency, measureTransfer } from '../tools/telecom/measurements.mjs';
import { operatorCodes, readList } from '../tools/telecom/operators.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('HTTP errors do not become latency or throughput readings', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
  await assert.rejects(measureLatency(), /Insufficient/);
  await assert.rejects(measureTransfer('upload'), /503/);
  await assert.rejects(measureTransfer('download'), /503/);
});

test('latency excludes warmup and failed requests and takes the median', async t => {
  let elapsed = 0;
  const durations = [300, 24, 30, 500, 28];
  t.mock.method(performance, 'now', () => elapsed);
  t.mock.method(globalThis, 'fetch', async () => {
    const ms = durations.shift();
    elapsed += ms;
    return { ok: ms !== 30, arrayBuffer: async () => new ArrayBuffer(0) };
  });
  assert.equal(await measureLatency(), 28);
});

test('upload computes Mbps from acknowledged bytes independently of download', async t => {
  let elapsed = 0;
  t.mock.method(performance, 'now', () => elapsed);
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    assert.equal(options.method, 'POST');
    elapsed += options.body.byteLength / 1000;
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
  });
  assert.equal(await measureTransfer('upload'), 8);
});

test('truncated downloads are never reported as successful', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('short'));
  await assert.rejects(measureTransfer('download'), /Incomplete/);
});

test('operator IDs preserve their leading zero and support Arabic and Persian digits', () => {
  assert.deepEqual(operatorCodes('٤٢١', '۰۱'), { mcc: '421', mnc: '01' });
  assert.deepEqual(operatorCodes('001', '002'), { mcc: '001', mnc: '002' });
  assert.deepEqual(operatorCodes('421', ''), { mcc: '421' });
  for (const codes of [['', '01'], ['42', ''], ['421', '0'], ['4e1', '01'], ['421', '-1']]) {
    assert.throws(() => operatorCodes(...codes), RangeError);
  }
});

test('only a successful empty operator list means no matches', async t => {
  const replies = [
    Response.json({ success: false }, { status: 429 }),
    Response.json({ success: false, result: [] }),
    Response.json({ success: true, result: {} }),
    Response.json({ success: true, result: [] }),
  ];
  t.mock.method(globalThis, 'fetch', async () => replies.shift());
  await assert.rejects(readList('operators'), { status: 429 });
  await assert.rejects(readList('operators'), /Invalid/);
  await assert.rejects(readList('operators'), /Invalid/);
  assert.deepEqual(await readList('operators'), []);
});

test('both app entry points link directly to the three guides', () => {
  for (const name of ['index.html', 'soor-net/index.html']) {
    const page = read('company/projects/apps/' + name);
    for (const site of ['appguidesys', 'netguide', 'soorlookup']) {
      assert.ok(page.includes('href="https://' + site + '.connecttag.org/"'));
    }
    assert.ok(page.includes('<site-header>') && page.includes('<site-footer>'));
  }
});

// Exercise the page controllers against a minimal document, without external requests.
function pageController(tool, imports) {
  const html = read('tools/telecom/' + tool + '/index.html');
  const source = html.split('<script type="module">')[1].split('</script>')[0]
    .replace(/\s*import .*?;/, '');
  const element = () => ({
    style: {}, value: '', classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {}, removeAttribute() {}, addEventListener() {},
    append(...children) { this.children = children; },
    replaceChildren(...children) { this.children = children; },
  });
  const fields = new Map();
  const get = id => {
    if (!fields.has(id)) fields.set(id, element());
    return fields.get(id);
  };
  const document = {
    getElementById: get, createElement: element,
    querySelector: get, querySelectorAll: () => [],
    addEventListener(name, handler) { if (name === 'DOMContentLoaded') handler(); },
  };
  const window = {};
  runInNewContext(source, { window, document, ...imports });
  return { get, window };
}

test('a failed upload preserves the download and reports partial completion', async () => {
  const { window, get } = pageController('speed-test', {
    measureLatency: async () => 20,
    measureTransfer: async mode => {
      if (mode === 'upload') throw new Error('Upload failed');
      return 100;
    },
  });
  await window.startSpeedTest();
  assert.equal(get('download-val').textContent, '100.00 Mbps');
  assert.equal(get('upload-val').textContent, 'تعذّر القياس');
  assert.equal(get('ping-val').textContent, '20 ms');
  assert.match(get('status-text').textContent, /المتاحة فقط/);
  assert.equal(get('start-btn').disabled, false);
});

test('operator form displays an outage and a successful empty response differently', async () => {
  for (const failure of [true, false]) {
    const { get, window } = pageController('network-lookup', {
      operatorCodes,
      readList: async () => {
        if (failure) throw new Error('Not available');
        return [];
      },
    });
    get('mccInput').value = '٤٢١';
    window.onTurnstileSuccess('test-only');
    await get('btnMccSearch').onclick();
    const title = get('resultsContent').children[0].children[0].textContent;
    assert.equal(title, failure ? 'تعذّر تحميل بيانات المشغّلين' : 'لا توجد نتائج مطابقة');
    assert.equal(get('btnMccSearch').disabled, false);
  }
});
