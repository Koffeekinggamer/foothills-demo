import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_OPENAI_MODEL,
  DEFAULT_OPENAI_QUALITY,
  DEFAULT_XAI_MODEL,
  PROVIDER_TIMEOUT_MS,
  buildEditPayload,
  buildOpenAIForm,
  editRoomImage,
  finishPrompt,
  resolveProvider,
} from '../functions/_lib/visualize-provider.js';

const JPEG_B64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const ROOM = `data:image/jpeg;base64,${JPEG_B64}`;
const TABLE = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4TAYAAAAvAAAAAAfQ//73v/+BiOh/AAA=';

test('the prompt places only the table and keeps catalog chairs out unless the note asks', () => {
  const quiet = finishPrompt('Natural Walnut', 'Replace my current table, keep my chairs');
  assert.match(quiet, /Natural Walnut/);
  assert.equal(/keep my chairs/.test(quiet), false);
  assert.equal(/Shopper note/.test(quiet), false);
  assert.match(quiet, /ONLY the dining table/i);
  assert.match(quiet, /Do not bring in extra chairs/i);
  assert.match(quiet, /existing chairs/i);
  assert.equal(/[\u2013\u2014]/.test(quiet), false);

  const shown = finishPrompt("Keep table's shown wood & stain", '');
  assert.match(shown, /Keep the wood species, grain, and stain finish shown on the table in the second image/);
  assert.equal(/Finish the table in Keep table/.test(shown), false);

  const asked = finishPrompt('Cherry', 'Please add the matching chairs from the catalog photo');
  assert.equal(/asks for chairs/i.test(asked), false);
  assert.match(asked, /Do not bring in extra chairs/i);

  const refused = finishPrompt('Cherry', 'Do not add chairs');
  assert.match(refused, /Do not bring in extra chairs/i);
});

test('the prompt preserves real base panels and through-beam depth while stripping only studio backdrop', () => {
  const prompt = finishPrompt('Natural Walnut', 'Replace my current table, keep my chairs');
  assert.match(prompt, /every real structural feature/i);
  assert.match(prompt, /black metal\/steel panels/i);
  assert.match(prompt, /when present in the catalog photo/i);
  assert.match(prompt, /3D front-to-back depth/i);
  assert.match(prompt, /through-beam/i);
  assert.match(prompt, /mortise-and-tenon/i);
  assert.match(prompt, /outer-face protrusion/i);
  assert.match(prompt, /never flip, double, or float the end block on the inner face/i);
  assert.match(prompt, /straight, rigid, true-perspective/i);
  assert.match(prompt, /stretcher\/beam, apron, and leg geometry/i);
  assert.match(prompt, /aligned axes/i);
  assert.match(prompt, /zero warping, bending, or sagging/i);
  assert.match(prompt, /white or studio backdrop/i);
  assert.match(prompt, /genuinely open negative space/i);
  assert.match(prompt, /open trestle/i);
  assert.match(prompt, /floor, rug, baseboard/i);
  assert.equal(/no solid infill panels/i.test(prompt), false);
  assert.match(prompt, /ONLY the dining table/i);
  assert.match(prompt, /Do not bring in extra chairs/i);
  assert.match(prompt, /Natural Walnut/);
  assert.match(prompt, /FINISH PRIORITY/i);
  assert.equal(/[\u2013\u2014]/.test(prompt), false);

  const shown = finishPrompt("Keep table's shown wood & stain", '');
  assert.match(shown, /Keep the wood species, grain, and stain finish shown on the table in the second image/);
  assert.match(shown, /black metal\/steel panels/i);
  assert.equal(/Finish the table in Keep table/.test(shown), false);
});

test('species and stain renders keep the table geometry and change only the finish', () => {
  const geometry = /Keep the exact table geometry, silhouette, base type, leg and pedestal count, and proportions from the table reference image/;
  const onlyFinish = /Change only the wood color and finish/;
  const noReshape = /Do not add, remove, or reshape legs, pedestals, aprons, or tops/;
  const speciesOnly = finishPrompt('Brown Maple', '');
  const stainRender = finishPrompt('Brown Maple', '', {
    stainPrompt: 'Onyx OCS-230. Near black translucent stain. Grain stays visible.',
    stainLabel: 'Onyx',
    stainType: 'stain',
    stainHasChip: true,
  });
  for (const prompt of [speciesOnly, stainRender]) {
    assert.match(prompt, geometry);
    assert.match(prompt, onlyFinish);
    assert.match(prompt, noReshape);
    assert.equal(/[\u2013\u2014]/.test(prompt), false);
  }
  assert.match(speciesOnly, /FINISH PRIORITY/);
  assert.equal(/STAIN PRIORITY/.test(speciesOnly), false);
  assert.match(stainRender, /STAIN PRIORITY/);
  assert.match(stainRender, /Onyx/);
});

test('species and stain renders apply one finish to the whole piece', () => {
  const wholePiece = /WHOLE PIECE: Apply the chosen .+ species and stain to every wood surface of the product, including the top, base, legs, aprons, trestle, pedestal, and stretchers/;
  const removeContrast = /Remove the original two-tone or painted contrast/;
  const oneFinish = /entire piece is one species and finish/;
  const keepGeometry = /Keep the exact table geometry, base type, and leg and pedestal count/;
  const leaveRoom = /Leave chairs, other furniture, and the room untouched/;
  const allSurfaces = /every wood surface of the table, including the top, base, legs, aprons, trestle, pedestal, and stretchers/;
  const geometry = /Keep the exact table geometry, silhouette, base type, leg and pedestal count, and proportions from the table reference image/;
  const speciesOnly = finishPrompt('Brown Maple', '');
  const stainRender = finishPrompt('Cherry', '', {
    stainPrompt: 'Michaels OCS-113. Medium dark warm brown. Grain stays visible.',
    stainLabel: 'Michaels',
    stainType: 'stain',
    stainHasChip: true,
  });
  for (const prompt of [speciesOnly, stainRender]) {
    assert.match(prompt, wholePiece);
    assert.match(prompt, removeContrast);
    assert.match(prompt, oneFinish);
    assert.match(prompt, keepGeometry);
    assert.match(prompt, leaveRoom);
    assert.match(prompt, allSurfaces);
    assert.match(prompt, geometry);
    assert.match(prompt, /Do not add, remove, or reshape legs, pedestals, aprons, or tops/);
    assert.equal(/[\u2013\u2014]/.test(prompt), false);
  }
  assert.match(stainRender, /Apply Michaels to every wood surface of the entire piece/);
  assert.equal(/whole piece in that paint/.test(stainRender), false);

  const blackPaint = finishPrompt('Oak', '', {
    stainPrompt: 'Black paint, OCS-343. Opaque black paint that hides the wood grain.',
    stainLabel: 'Black (paint)',
    stainType: 'paint',
    stainHasChip: true,
  });
  assert.match(blackPaint, wholePiece);
  assert.match(blackPaint, /This paint selection covers the whole piece in that paint/);
  assert.match(blackPaint, /Make the top, base, legs, aprons, trestle, pedestal, and stretchers that same paint/);
  assert.match(blackPaint, geometry);
  assert.equal(/[\u2013\u2014]/.test(blackPaint), false);

  const shown = finishPrompt("Keep table's shown wood & stain", '');
  assert.equal(/WHOLE PIECE/.test(shown), false);
  assert.equal(/Remove the original two-tone or painted contrast/.test(shown), false);

  const twoTone = finishPrompt('Painted / Two-Tone', '');
  assert.equal(/Remove the original two-tone or painted contrast/.test(twoTone), false);
  assert.match(twoTone, /two-tone/i);
});

test('a chosen species or stain reaches a priority finish block with color, grain, and character', () => {
  const cherry = finishPrompt('Cherry', '');
  assert.match(cherry, /FINISH PRIORITY/);
  assert.match(cherry, /Cherry/);
  assert.match(cherry, /warm reddish brown|reddish/i);
  assert.match(cherry, /grain/i);
  assert.match(cherry, /character/i);
  assert.match(cherry, /third image|IMAGE_2/i);
  const finishAt = cherry.search(/FINISH PRIORITY/);
  const geometryAt = cherry.search(/every real structural feature/i);
  assert.ok(finishAt >= 0 && geometryAt > finishAt, 'finish block should lead the geometry rules');
  assert.equal(/Finish the table in Cherry\./.test(cherry), false);

  const oak = finishPrompt('Quarter-Sawn White Oak', '');
  assert.match(oak, /ray fleck|tiger stripe/i);

  const hickory = finishPrompt('Hickory', '');
  assert.match(hickory, /pale cream to light honey/i);
  assert.match(hickory, /heartwood streaks/i);
  assert.match(hickory, /not a dark brown stain/i);
  assert.match(hickory, /OCS-100 Natural Hickory chip/i);

  const reclaimed = finishPrompt('Rustic / Reclaimed', '');
  assert.match(reclaimed, /nail holes|barnwood|reclaimed/i);

  const maple = finishPrompt('Brown Maple', '');
  assert.match(maple, /subtle|smooth|fine tight grain/i);

  const paint = finishPrompt('Painted / Two-Tone', '');
  assert.match(paint, /paint|two-tone/i);

  const shown = finishPrompt("Keep table's shown wood & stain", '');
  assert.match(shown, /Keep the wood species, grain, and stain finish shown on the table in the second image/);
  assert.equal(/FINISH PRIORITY/.test(shown), false);
  assert.equal(/[\u2013\u2014]/.test(cherry + oak + hickory + reclaimed + maple + paint), false);
});

test('natural species prompts use calibrated color and grain, and replace the catalog stain', () => {
  const cherry = finishPrompt('Cherry', '');
  assert.match(cherry, /salmon to amber/i);
  assert.match(cherry, /smooth fine grain/i);
  assert.match(cherry, /#[0-9a-f]{6}/i);
  assert.match(cherry, /REPLACES the catalog photo(?:'s|’) stain entirely/i);
  assert.match(cherry, /catalog photo(?:'s|’) color is not a reference/i);

  const maple = finishPrompt('Brown Maple', '');
  assert.match(maple, /lighter, cooler medium tan to light brown/i);
  assert.match(maple, /gray-brown mineral streaks/i);
  assert.match(maple, /no red cast/i);
  assert.match(maple, /fine tight grain/i);
  assert.notEqual(maple.match(/#[0-9a-f]{6}/i)?.[0]?.toLowerCase(), cherry.match(/#[0-9a-f]{6}/i)?.[0]?.toLowerCase());

  const qswo = finishPrompt('Quarter-Sawn White Oak', '');
  assert.match(qswo, /golden light tan to honey/i);
  assert.match(qswo, /NOT orange-brown/i);
  assert.match(qswo, /ray fleck/i);

  const hickory = finishPrompt('Hickory', '');
  assert.match(hickory, /pale cream to light honey/i);
  assert.match(hickory, /#a48060/i);
  assert.match(hickory, /tan and brown heartwood streaks/i);
  assert.match(hickory, /not a dark brown stain/i);
  assert.match(hickory, /Keep the overall table light/i);
  assert.equal(/dark brown contrast|creamy sapwood to brown heartwood/i.test(hickory), false);

  const walnut = finishPrompt('Natural Walnut', '');
  assert.match(walnut, /medium golden brown/i);
  assert.match(walnut, /PCL Natural walnut chip/i);

  const rusticWalnut = finishPrompt('Rustic Walnut', '');
  assert.match(rusticWalnut, /rustic walnut/i);
  assert.match(rusticWalnut, /knots/i);
  assert.match(rusticWalnut, /clear natural coat/i);

  const oak = finishPrompt('Oak', '');
  assert.match(oak, /light tan with pinkish cast/i);
  assert.match(oak, /open cathedral grain/i);

  const spalted = finishPrompt('Spalted Maple', '');
  assert.match(spalted, /pale cream/i);
  assert.match(spalted, /spalt lines/i);

  const paint = finishPrompt('Painted / Two-Tone', '');
  assert.match(paint, /painted/i);
  assert.match(paint, /two-tone/i);

  const reclaimed = finishPrompt('Rustic / Reclaimed', '');
  assert.match(reclaimed, /weathered|barnwood|reclaimed/i);

  assert.equal(/[\u2013\u2014]/.test(cherry + maple + qswo + hickory + walnut + oak + spalted + paint + reclaimed), false);
});

test('the prompt keeps the room pixel-faithful and the catalog table height', () => {
  const prompt = finishPrompt('Quarter-Sawn White Oak', '', {
    tableTitle: 'Amish Arts and Crafts Pub Table',
    tableHandle: 'arts-crafts-pub-table',
  });
  assert.match(prompt, /pixel-faithful/i);
  assert.match(prompt, /Do not keep, add, or alter any people/i);
  assert.match(prompt, /remove them and show only the room/i);
  assert.match(prompt, /outside the table and its contact shadow/i);
  assert.match(prompt, /never recolor, retexture, or replace floors, walls, baseboards, rugs, or decor/i);
  assert.match(prompt, /wood species applies ONLY to the table/i);
  assert.match(prompt, /true catalog proportions and height/i);
  assert.match(prompt, /pub height/i);
  assert.equal(/[\u2013\u2014]/.test(prompt), false);

  const dining = finishPrompt('Cherry', '', {
    tableTitle: 'Fenmore Leg Amish Dining Table',
    tableHandle: 'fenmore-leg-amish-dining-table',
  });
  assert.match(dining, /true catalog proportions and height/i);
  assert.equal(/pub height/i.test(dining), false);
});

test('the xAI payload puts the room in IMAGE_0 and the table in IMAGE_1', () => {
  const prompt = finishPrompt('Natural Walnut', 'Replace my current table, keep my chairs', { provider: 'xai' });
  assert.match(prompt, /<IMAGE_0>/);
  assert.match(prompt, /<IMAGE_1>/);
  const payload = buildEditPayload({
    model: DEFAULT_XAI_MODEL,
    prompt,
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
  });
  assert.equal(payload.model, 'grok-imagine-image-2.0');
  assert.equal(payload.response_format, 'b64_json');
  assert.equal(payload.resolution, '1k');
  assert.equal(payload.images.length, 2);
  assert.equal(payload.images[0].url, ROOM);
  assert.equal(payload.images[1].url, TABLE);
  assert.match(payload.prompt, /dining room shown in <IMAGE_0>/);
  assert.match(payload.prompt, /dining table from <IMAGE_1>/);
});

test('OpenAI is the default when OPENAI_API_KEY is set, and xAI is the fallback', () => {
  assert.equal(resolveProvider({ OPENAI_API_KEY: 'oa', XAI_API_KEY: 'xai' }), 'openai');
  assert.equal(resolveProvider({ XAI_API_KEY: 'xai' }), 'xai');
  assert.equal(resolveProvider({ OPENAI_API_KEY: 'oa', VISUALIZER_PROVIDER: 'xai', XAI_API_KEY: 'xai' }), 'xai');
  assert.equal(resolveProvider({ XAI_API_KEY: 'xai', VISUALIZER_PROVIDER: 'openai', OPENAI_API_KEY: 'oa' }), 'openai');
  assert.equal(resolveProvider({}), 'openai');
});

test('a missing image key returns 503 and never calls the image API', async () => {
  let called = 0;
  const result = await editRoomImage({}, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Cherry',
    fetchImpl: async () => {
      called += 1;
      return new Response('{}', { status: 200 });
    },
  });
  assert.equal(called, 0);
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.equal(result.code, 'not_configured');
  assert.match(result.error, /not available yet/);
  assert.equal(/[\u2013\u2014]/.test(result.error), false);
});

test('editRoomImage posts OpenAI multipart image[] with the room first and the table second', async () => {
  let posted = null;
  const result = await editRoomImage({ OPENAI_API_KEY: 'test-openai' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: "Keep table's shown wood & stain",
    fetchImpl: async (url, init) => {
      posted = { url: String(url), headers: init.headers, body: init.body };
      return new Response(JSON.stringify({ data: [{ b64_json: 'abc123' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert.equal(result.ok, true);
  assert.equal(result.b64, 'abc123');
  assert.equal(posted.url, 'https://api.openai.com/v1/images/edits');
  assert.equal(posted.headers.Authorization, 'Bearer test-openai');
  assert.equal(posted.headers['Content-Type'], undefined);
  assert.equal(posted.body.get('model'), DEFAULT_OPENAI_MODEL);
  assert.equal(posted.body.get('n'), '1');
  assert.equal(DEFAULT_OPENAI_MODEL, 'gpt-image-2.6-sunburst');
  assert.equal(posted.body.get('output_format'), 'jpeg');
  assert.equal(posted.body.get('quality'), 'high');
  assert.equal(posted.body.get('input_fidelity'), null);
  assert.match(posted.body.get('prompt'), /first image/i);
  assert.match(posted.body.get('prompt'), /second image/i);
  const images = posted.body.getAll('image[]');
  assert.equal(images.length, 2);
  assert.equal(images[0].name, 'room.jpg');
  assert.match(images[1].name, /^table\./);
  assert.equal(images[0].type, 'image/jpeg');
});

test('a non-keep finish posts the species swatch as a third image[] and names Brown Maple in the prompt', async () => {
  let posted = null;
  const result = await editRoomImage({ OPENAI_API_KEY: 'test-openai' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    swatchDataUrl: TABLE,
    finishLabel: 'Brown Maple',
    fetchImpl: async (url, init) => {
      posted = { url: String(url), headers: init.headers, body: init.body };
      return new Response(JSON.stringify({ data: [{ b64_json: 'abc123' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert.equal(result.ok, true);
  assert.match(posted.body.get('prompt'), /Brown Maple/);
  assert.match(posted.body.get('prompt'), /FINISH PRIORITY/);
  const images = posted.body.getAll('image[]');
  assert.equal(images.length, 3);
  assert.equal(images[0].name, 'room.jpg');
  assert.match(images[1].name, /^table\./);
  assert.match(images[2].name, /^swatch\./);
});

test('the default gpt-image-2.6-sunburst request includes the finish swatch image[]', async () => {
  let posted = null;
  const result = await editRoomImage({ OPENAI_API_KEY: 'test-openai' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    swatchDataUrl: TABLE,
    finishLabel: 'Cherry',
    tableTitle: 'Amish Arts and Crafts Pub Table',
    tableHandle: 'arts-crafts-pub-table',
    fetchImpl: async (_url, init) => {
      posted = init.body;
      return new Response(JSON.stringify({ data: [{ b64_json: 'abc123' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert.equal(result.ok, true);
  assert.equal(posted.get('model'), 'gpt-image-2.6-sunburst');
  assert.equal(DEFAULT_OPENAI_MODEL, 'gpt-image-2.6-sunburst');
  assert.equal(posted.get('input_fidelity'), null);
  const images = posted.getAll('image[]');
  assert.equal(images.length, 3);
  assert.equal(images[0].name, 'room.jpg');
  assert.match(images[1].name, /^table\./);
  assert.match(images[2].name, /^swatch\./);
  assert.match(posted.get('prompt'), /Cherry/);
  assert.match(posted.get('prompt'), /pub height/i);
});

test('input_fidelity is high only for gpt-image-1 and gpt-image-1.5', async () => {
  let form = null;
  await editRoomImage({ OPENAI_API_KEY: 'test-openai', OPENAI_IMAGE_MODEL: 'gpt-image-1.5' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Cherry',
    fetchImpl: async (_url, init) => {
      form = init.body;
      return new Response(JSON.stringify({ data: [{ b64_json: 'abc123' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert.equal(form.get('model'), 'gpt-image-1.5');
  assert.equal(form.get('input_fidelity'), 'low');
});

test('gpt-image-1.5 keeps input_fidelity high when the shopper keeps the shown finish', async () => {
  let form = null;
  await editRoomImage({ OPENAI_API_KEY: 'test-openai', OPENAI_IMAGE_MODEL: 'gpt-image-1.5' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: "Keep table's shown wood & stain",
    fetchImpl: async (_url, init) => {
      form = init.body;
      return new Response(JSON.stringify({ data: [{ b64_json: 'abc123' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert.equal(form.get('model'), 'gpt-image-1.5');
  assert.equal(form.get('input_fidelity'), 'high');
});

test('buildOpenAIForm sends quality high, fidelity on gpt-image-1.5, and omits fidelity on sunburst', () => {
  assert.equal(DEFAULT_OPENAI_QUALITY, 'high');
  assert.equal(PROVIDER_TIMEOUT_MS, 55_000);

  const sunburst = buildOpenAIForm({
    model: 'gpt-image-2.6-sunburst',
    prompt: 'Place the table.',
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
  });
  assert.equal(sunburst.get('quality'), 'high');
  assert.equal(sunburst.get('n'), '1');
  assert.equal(sunburst.get('input_fidelity'), null);

  const image15 = buildOpenAIForm({
    model: 'gpt-image-1.5',
    prompt: 'Place the table.',
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
  });
  assert.equal(image15.get('quality'), 'high');
  assert.equal(image15.get('input_fidelity'), 'high');

  const image15Recolor = buildOpenAIForm({
    model: 'gpt-image-1.5',
    prompt: 'Place the table.',
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Cherry',
  });
  assert.equal(image15Recolor.get('input_fidelity'), 'low');

  const image25 = buildOpenAIForm({
    model: 'gpt-image-2.5-preview',
    prompt: 'Place the table.',
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
  });
  assert.equal(image25.get('input_fidelity'), null);

  const qualityOverride = buildOpenAIForm({
    model: 'gpt-image-2.6-sunburst',
    prompt: 'Place the table.',
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    env: { OPENAI_IMAGE_QUALITY: 'medium' },
  });
  assert.equal(qualityOverride.get('quality'), 'medium');

  const fidelityOverride = buildOpenAIForm({
    model: 'gpt-image-2.6-sunburst',
    prompt: 'Place the table.',
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    env: { OPENAI_INPUT_FIDELITY: 'high' },
  });
  assert.equal(fidelityOverride.get('input_fidelity'), 'high');
});

test('input_fidelity is omitted when the OpenAI model is not gpt-image-1', async () => {
  let form = null;
  await editRoomImage({ OPENAI_API_KEY: 'test-openai', OPENAI_IMAGE_MODEL: 'dall-e-2' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Cherry',
    fetchImpl: async (_url, init) => {
      form = init.body;
      return new Response(JSON.stringify({ data: [{ b64_json: 'abc123' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert.equal(form.get('model'), 'dall-e-2');
  assert.equal(form.get('input_fidelity'), null);
});

test('xAI remains available when OPENAI_API_KEY is unset', async () => {
  let posted = null;
  const result = await editRoomImage({ XAI_API_KEY: 'test-xai' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: "Keep table's shown wood & stain",
    fetchImpl: async (url, init) => {
      posted = { url: String(url), headers: init.headers, body: JSON.parse(init.body) };
      return new Response(JSON.stringify({ data: [{ b64_json: 'abc123' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert.equal(result.ok, true);
  assert.equal(posted.url, 'https://api.x.ai/v1/images/edits');
  assert.equal(posted.headers.Authorization, 'Bearer test-xai');
  assert.equal(posted.body.images[0].url, ROOM);
  assert.equal(posted.body.images[1].url, TABLE);
  assert.equal(posted.body.model, 'grok-imagine-image-2.0');
});

test('a provider timeout maps to a friendly 504', async () => {
  const result = await editRoomImage({ OPENAI_API_KEY: 'test-openai' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Cherry',
    timeoutMs: 20,
    fetchImpl: (_url, init) => new Promise((_, reject) => {
      init.signal.addEventListener('abort', () => {
        const err = new Error('aborted');
        err.name = 'AbortError';
        reject(err);
      });
    }),
  });
  assert.equal(result.ok, false);
  assert.equal(result.status, 504);
  assert.equal(result.code, 'timeout');
});

test('upstream failure logs a safe OpenAI error and maps model access', async () => {
  const logs = [];
  const original = console.error;
  console.error = (...args) => { logs.push(args); };
  try {
    const fail = await editRoomImage({ OPENAI_API_KEY: 'secret-openai-key' }, {
      roomDataUrl: ROOM,
      tableDataUrl: TABLE,
      finishLabel: 'Cherry',
      fetchImpl: async () => new Response(JSON.stringify({
        error: {
          type: 'invalid_request_error',
          code: 'organization_verification_required',
          message: 'Your organization must be verified to use this model.',
        },
      }), { status: 403, headers: { 'content-type': 'application/json' } }),
    });
    assert.equal(fail.ok, false);
    assert.equal(fail.status, 502);
    assert.equal(fail.code, 'model_access');
    assert.equal(fail.debug.provider, 'openai');
    assert.equal(fail.debug.model, DEFAULT_OPENAI_MODEL);
    assert.equal(fail.debug.upstreamStatus, 403);
    assert.equal(fail.debug.upstreamCode, 'organization_verification_required');
    assert.match(fail.debug.upstreamMessage, /verified/);
    const dumped = JSON.stringify(logs);
    assert.match(dumped, /\[visualize\]/);
    assert.equal(dumped.includes('secret-openai-key'), false);
    assert.equal(dumped.includes('Bearer'), false);
  } finally {
    console.error = original;
  }
});

test('upstream failure and an empty image payload map to a friendly 502', async () => {
  const fail = await editRoomImage({ OPENAI_API_KEY: 'test-openai' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Cherry',
    fetchImpl: async () => new Response('nope', { status: 500 }),
  });
  assert.equal(fail.ok, false);
  assert.equal(fail.status, 502);

  const empty = await editRoomImage({ OPENAI_API_KEY: 'test-openai' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Cherry',
    fetchImpl: async () => new Response(JSON.stringify({ data: [{}] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }),
  });
  assert.equal(empty.ok, false);
  assert.equal(empty.status, 502);
  assert.equal(empty.code, 'invalid_response');
});
