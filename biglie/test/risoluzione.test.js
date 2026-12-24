import test from "node:test";
import assert from "node:assert/strict";
import { Disegno } from "../disegno.js";

const nuovo = () => {
  const d = new Disegno({ getContext: () => ({}), width: 0, height: 0, ownerDocument: { defaultView: { devicePixelRatio: 1 } } });
  d.misura(900, 1600);
  return d;
};
const vai = (d, secondi, fps) => { for (let t = 0; t < secondi; t += 1 / fps()) d.adatta(1 / fps()); };

test("se i fotogrammi li frena il browser la risoluzione torna piena", () => {
  const d = nuovo();
  assert.equal(d.tela.width, 900);
  vai(d, 50, () => 30);
  assert.equal(d.tela.width, 900);
});

test("se il computer è lento la risoluzione scende, e risale quando si riprende", () => {
  const d = nuovo();
  vai(d, 12, () => (d.qualita ? 50 : 35));
  assert.ok(d.tela.width < 900);
  vai(d, 60, () => 60);
  assert.equal(d.tela.width, 900);
});
