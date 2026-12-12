@setupApplicationTest
@setupDocCollabFake
Feature: Docs | Editor

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: The paper shows the editor once the doc has synced, and edits go into the doc

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The paper shows the read-only body
    And The collab connection is connected
    And The collab server syncs the content "<p data-block-id='aaaaaaaaaaaa'>Ship it.</p>"
    And The paper shows the editor, editable
    And User types " Today." at the end of the editor
    And The doc content on the collab connection is "Ship it. Today."

  Scenario: Without doccontent.update the editor is read-only

    Given User_1 has doccontent.update permission set to 0
    And A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The paper shows the editor, read-only

  Scenario: A locked doc opens the editor read-only

    Given A locked doc "Release plan" with the content "<p>Ship it.</p>" and the tag "launch"
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The paper shows the editor, read-only

  Scenario: A read-only connection opens the editor read-only

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The server holds the connection read-only
    And The paper shows the editor, read-only

  Scenario: Another schema version opens the editor read-only

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>" in schema version 3
    And The paper shows the editor, read-only

  Scenario: Without a collab server the paper shows the read-only body

    Given No collab server is configured
    And A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The paper shows the read-only body

  Scenario: A connection that closes before it syncs leaves the read-only body

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server closes the connection with 1009
    And The paper shows the read-only body

  Scenario: The format toolbar formats text, sets and removes a link and inserts a table

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p data-block-id='aaaaaaaaaaaa'>Ship it.</p>"
    And The paper shows the editor, editable
    And User selects all the text of the editor
    And User clicks the "bold" format button
    And The editor shows "Ship it." as "strong"
    And User clicks the "link" format button
    And User sets the link "https://example.com"
    And The editor shows "Ship it." as "a"
    And User clicks the "link" format button
    And User removes the link
    And The editor has no "a"
    And User clicks the "table" format button
    And The editor has 3 table rows

  Scenario: The format buttons are missing when the editor is read-only

    Given A locked doc "Release plan" with the content "<p>Ship it.</p>" and the tag "launch"
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The paper shows the editor, read-only
    And The editor has no format buttons

  Scenario: The save status follows the provider's unsynced changes

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The save status is "saved"
    And Closing the tab does not warn
    And The collab server reports 2 unsynced changes
    And The save status is "saving"
    And The save status reads "Saving"
    And Closing the tab warns
    And The collab server reports 0 unsynced changes
    And The save status is "saved"
    And Closing the tab does not warn

  Scenario: The save status says Offline while disconnected and Saved again once back

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The collab connection goes disconnected
    And The save status is "offline"
    And The paper shows the editor, editable
    And The collab connection goes connected
    And The save status is "saved"

  Scenario: The save status shows unsaved since the server's message and saved clears it

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The collab server sends {"type":"unsaved","since":"2026-12-04T10:00:00.000Z"}
    And The save status is "unsaved"
    And The save status reads "Not saved since"
    And The collab server sends {"type":"saved"}
    And The save status is "saved"

  Scenario: A locked doc shows the locked banner and no save status

    Given A locked doc "Release plan" with the content "<p>Ship it.</p>" and the tag "launch"
    And User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And A banner says "This doc is locked"
    And No save status shows

  Scenario: The locked banner shows when the server holds the connection read-only because of a lock

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The server holds the connection read-only
    And A banner says "This doc is locked"

  Scenario: Read-only access shows the read-only banner

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The collab server sends {"type":"access","readOnly":true,"reason":"access"}
    And A banner says "You can read this doc but not edit it"

  Scenario: A newer schema shows the reload banner

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>" in schema version 3
    And A banner says "Reload the page to edit it"

  Scenario: An access back to writable reloads the editor on a fresh Y.Doc and clears the banner

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The collab server sends {"type":"access","readOnly":true,"reason":"locked"}
    And A banner says "This doc is locked"
    And The collab server sends {"type":"access","readOnly":false,"reason":"unlocked"}
    And The collab server syncs the content "<p>Ship it.</p>"
    And The editor is a fresh Y.Doc with the content "Ship it."
    And No banner shows
    And The collab connection goes connected
    And The save status is "saved"

  Scenario: The deleted message shows that the doc was deleted

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The collab server sends {"type":"deleted"}
    And The doc page says the doc was deleted with a link back to Docs

  Scenario: Closing the connection with 4401 shows that the doc was deleted

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p>Ship it.</p>"
    And The collab server closes the connection with 4401
    And The doc page says the doc was deleted with a link back to Docs

  Scenario: A doc with Clio suggestions shows each kind in the editor

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs Clio suggestions
    And The editor shows the suggestion marks and "5" proposed blocks, one of them streaming

  Scenario: A proposed block is framed and tinted as an insert or a delete suggestion

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs Clio suggestions
    And The proposed block with "Add a rollback step." has the "insert" suggestion frame
    And The proposed block with "Remove the old checklist." has the "delete" suggestion frame

  Scenario: The read-only body shows Clio suggestions too

    Given A doc "Release plan" with Clio suggestions as its content
    When User opens that doc
    And The read-only body shows the suggestion marks and "5" proposed blocks

  Scenario: Accept an inline suggestion from its popover

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs Clio suggestions
    And User clicks the suggested text "quickly"
    And User chooses "accept" in the suggestion popover
    And The editor shows "quickly" with no suggestion on it

  Scenario: Reject an inline suggestion without a reason

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs Clio suggestions
    And User clicks the suggested text "slowly"
    And User chooses "reject" in the suggestion popover
    And User rejects without a reason
    And The editor shows "slowly" with no suggestion on it
    And The collab server received no rejection reason

  Scenario: Accept a proposed block

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs Clio suggestions
    And User chooses "accept" on the proposed block with "Add a rollback step."
    And The editor shows "Add a rollback step." with no suggestion on it

  Scenario: Edit a proposed block accepts it

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs Clio suggestions
    And User chooses "edit" on the proposed block with "New wording."
    And The editor shows "New wording." with no suggestion on it
    And The editor no longer shows "Old wording."

  Scenario: Typing into a suggestion accepts it

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs Clio suggestions
    And User types "X" into the suggested "rollback"
    And The editor shows "rXollback" with no suggestion on it

  Scenario: Reject a proposed block with a reason

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs Clio suggestions
    And User chooses "reject" on the proposed block with "Remove the old checklist."
    And User rejects with the reason "We still use it."
    And The editor shows "Remove the old checklist." with no suggestion on it
    And The collab server received the rejection reason "We still use it."

  Scenario: Stop a streaming suggestion

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs Clio suggestions
    And The proposed block with "Draft in progress" offers only "stop"
    And User chooses "stop" on the proposed block with "Draft in progress"
    And The editor no longer shows "Draft in progress"

  Scenario: A read-only editor offers no suggestion actions

    Given A locked doc "Release plan" with the content "<p>Ship it.</p>" and the tag "launch"
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs Clio suggestions
    And The paper shows the editor, read-only
    And The proposed blocks offer no actions
    And Clicking the suggested text "quickly" opens no popover
