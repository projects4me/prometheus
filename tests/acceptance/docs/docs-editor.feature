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
    And The collab server syncs the content "<p>Ship it.</p>" in schema version 2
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
    And The collab server closes the connection with 4401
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
