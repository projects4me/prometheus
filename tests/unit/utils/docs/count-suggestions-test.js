import { module, test } from 'qunit';
import { countSuggestions } from 'prometheus/utils/docs/count-suggestions';

const node = (attrs, marks = [], children = []) => ({
  attrs,
  marks: marks.map((markAttrs) => ({ attrs: markAttrs })),
  descendants(callback) {
    children.forEach((child) => {
      callback(child);
      child.descendants(callback);
    });
  },
});
const doc = (...children) => node({}, [], children);

module('Unit | Utility | docs/count-suggestions', function () {
  test('counts the distinct suggestions of the request, marks and blocks', function (assert) {
    let tree = doc(
      node({}, [{ id: 's1', requestId: '7' }, { id: 's1', requestId: '7' }]),
      node({ id: 's2', requestId: '7' }),
      node({}, [{ id: 's3', requestId: '8' }]),
      node({}, [{ id: 's4' }]),
    );
    assert.strictEqual(countSuggestions(tree, '7'), 2);
    assert.strictEqual(countSuggestions(tree, 7), 2);
    assert.strictEqual(countSuggestions(tree, '8'), 1);
    assert.strictEqual(countSuggestions(tree, '9'), 0);
  });
});
