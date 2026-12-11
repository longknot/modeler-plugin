import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';

// Read the supplied UMD fixture independently of the browser and mutable CDN tag.
export function libraryVersion(bundle) {
  const context = {};
  runInNewContext(bundle, context, { timeout: 1000 });
  const version = context.Modeler?.VERSION;
  assert.equal(typeof version, 'string', 'Fixture must export Modeler.VERSION');
  assert.match(version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/);
  return version;
}
