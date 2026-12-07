import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFire } from '../src/transition/fire.ts';

function fixture({ compile = true, link = true } = {}) {
  const deleted = { shaders: [], programs: [], buffers: [], draws: 0, lost: false };
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
    createShader: type => ({ type }), createProgram: () => ({}), createBuffer: () => ({}),
    getShaderParameter: () => compile, getProgramParameter: () => link,
    isContextLost: () => deleted.lost,
    deleteShader: shader => { if (shader) deleted.shaders.push(shader); },
    deleteProgram: program => { if (program) deleted.programs.push(program); },
    deleteBuffer: buffer => deleted.buffers.push(buffer),
    getAttribLocation: () => 0, getUniformLocation: () => ({}),
    drawArrays: () => deleted.draws++, getExtension: () => ({ loseContext: () => { deleted.lost = true; } }),
  };
  for (const name of ['shaderSource','compileShader','attachShader','linkProgram','useProgram','bindBuffer','bufferData','enableVertexAttribArray','vertexAttribPointer','viewport','uniform2f','uniform1f']) gl[name] = () => {};
  return { canvas: { getContext: () => gl, isConnected: false, width: 100, height: 100 }, deleted };
}
test('failed fire shaders/linking release allocated objects and return the CSS fallback signal', () => {
  for (const options of [{ compile: false }, { link: false }]) {
    const { canvas, deleted } = fixture(options);
    assert.equal(createFire(canvas), null);
    assert.equal(deleted.shaders.length, 2);
    assert.equal(deleted.programs.length, 1);
  }
  assert.equal(createFire({ getContext: () => null }), null);
});
test('fire stops drawing on context loss and releases program/buffer on unmount', async () => {
  const { canvas, deleted } = fixture();
  const fire = createFire(canvas);
  assert.equal(createFire(canvas), fire, 'StrictMode reuses the canvas renderer');
  fire.draw(0, 1, 0); assert.equal(deleted.draws, 1);
  deleted.lost = true; fire.draw(1, 1, 0); assert.equal(deleted.draws, 1);
  fire.dispose();
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(deleted.programs.length, 1); assert.equal(deleted.buffers.length, 1);
});
