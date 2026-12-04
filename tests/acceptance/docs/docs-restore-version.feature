@setupApplicationTest
@setupDocCollabFake
Feature: Docs | Restore a version

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1
    And A doc "Release plan" with the content "<p>Current text.</p>" and no tags
    And The doc has a named version "Yesterday draft" with the content "<p>Old text.</p>"

  Scenario: Cancelling the confirmation restores nothing

    When User opens that doc with that version selected
    And The collab connection is connected
    And User asks to restore the version
    And The restore confirmation says "Restore Yesterday draft (Jane Writer,"
    And User cancels the restore
    Then The collab connection was not asked to restore

  Scenario: Confirming restores the version and shows the current content

    When User opens that doc with that version selected
    And The collab connection is connected
    And User asks to restore the version
    And User confirms the restore
    And The collab connection was asked to restore that version
    And The server restores and the content becomes "<p>Old text.</p>"
    Then A toast says "Version restored."
    And The current content is shown
    And The doc body reads "Old text."

  Scenario Outline: A refused restore shows the reason under the banner

    When User opens that doc with that version selected
    And The collab connection is connected
    And User asks to restore the version
    And User confirms the restore
    And The server refuses to restore with "<code>"
    Then The restore error says "<message>"

    Examples:
      | code           | message                                                      |
      | forbidden      | You can't change this doc.                                   |
      | doc_locked     | The doc is locked. Ask its owner or a project admin.         |
      | not_found      | This version no longer exists.                               |
      | schema_version | This version was saved by a newer app. Reload the page.      |
      | failed         | The version could not be restored. Try again.                |
      | timeout        | The version could not be restored. Try again.                |

  Scenario: Restore is hidden while the connection is not connected

    When User opens that doc with that version selected
    Then The Restore this version button is hidden

  Scenario: Another user's restore reloads the body and shows a toast

    When User opens that doc
    And The collab connection is connected
    And Another user restores a version and the content becomes "<p>Old text.</p>"
    Then A toast says "Someone restored a version"
    And The doc body reads "Old text."
