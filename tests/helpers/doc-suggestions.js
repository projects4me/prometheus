/**
 * Docs that already contain Clio suggestions (contract 2.2 and 2.3), as Deltos HTML, for the editor and
 * acceptance tests: both marks, an insert and a delete block, a streaming block and a replaced block (a delete and
 * an insert proposed block that share one block id). Build the Y.Doc with `buildDocYDoc(SUGGESTIONS_HTML)`; the
 * same HTML is the content of a Mirage `doccontent`.
 */

const ATTRIBUTES =
  'data-suggestion-source="agent" data-suggestion-authorid="9" data-suggestion-actedfor="7" data-suggestion-requestid="3" data-suggestion-createdat="2026-12-04T10:00:00.000Z"';

export const INSERT_MARK = `<ins data-suggestion-id="s_000000000001" ${ATTRIBUTES}>quickly </ins>`;
export const DELETE_MARK = `<del data-suggestion-id="s_000000000002" ${ATTRIBUTES}>slowly </del>`;

export const MARKS_HTML = `<p data-block-id="aaaaaaaaaaaa">Ship ${INSERT_MARK}${DELETE_MARK}on Friday.</p>`;

export const INSERT_BLOCK_HTML = `<section data-proposed-block data-op="insert" data-block-id="bbbbbbbbbbbb" data-suggestion-id="s_000000000003" data-suggestion-reason="The plan lacks a rollback step." ${ATTRIBUTES}><p data-block-id="bbbbbbbbbbb1">Add a rollback step.</p></section>`;
export const DELETE_BLOCK_HTML = `<section data-proposed-block data-op="delete" data-block-id="cccccccccccc" data-suggestion-id="s_000000000004" data-suggestion-reason="Out of date." ${ATTRIBUTES}><p data-block-id="ccccccccccc1">Remove the old checklist.</p></section>`;
export const STREAMING_BLOCK_HTML = `<section data-proposed-block data-op="insert" data-streaming="true" data-block-id="dddddddddddd" data-suggestion-id="s_000000000005" ${ATTRIBUTES}><p data-block-id="ddddddddddd1">Draft in progress</p></section>`;
export const REPLACED_BLOCK_HTML =
  `<section data-proposed-block data-op="delete" data-block-id="eeeeeeeeeeee" data-suggestion-id="s_000000000006" ${ATTRIBUTES}><p data-block-id="eeeeeeeeeee1">Old wording.</p></section>` +
  `<section data-proposed-block data-op="insert" data-block-id="eeeeeeeeeeee" data-suggestion-id="s_000000000006" ${ATTRIBUTES}><p data-block-id="eeeeeeeeeee2">New wording.</p></section>`;

export const SUGGESTIONS_HTML =
  MARKS_HTML +
  INSERT_BLOCK_HTML +
  DELETE_BLOCK_HTML +
  STREAMING_BLOCK_HTML +
  REPLACED_BLOCK_HTML;
