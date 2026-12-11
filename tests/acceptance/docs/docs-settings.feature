@setupApplicationTest
Feature: Docs | Page settings

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: Rename a doc

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And User opens the Page settings
    And User sets the doc title to "Roadmap"
    And User saves the Page settings
    Then The Page settings are closed
    And The doc page shows the title "Roadmap"

  Scenario: Lock and unlock a doc

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And User opens the Page settings
    And User switches the doc lock
    And User saves the Page settings
    Then The Page settings are closed
    And The doc page shows the lock as locked
    When User opens the Page settings
    And User switches the doc lock
    And User saves the Page settings
    Then The doc page shows the lock as unlocked

  Scenario: A refused lock change shows the error and leaves the doc as it was

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And Gaia refuses changes to the doc with "Only the owner or a project admin can change the lock."
    When User opens that doc
    And User opens the Page settings
    And User sets the doc title to "Roadmap"
    And User switches the doc lock
    And User saves the Page settings
    Then The Page settings show the error "Only the owner or a project admin can change the lock."
    And The Page settings show the title "Release plan" and the doc unlocked
    When User cancels the Page settings
    Then The doc page shows the title "Release plan"
    And The doc page shows the lock as unlocked

  Scenario: A reader without update permission sees the Page settings read-only

    Given User_1 has doc.update permission set to false
    And A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And User opens the Page settings
    Then The Page settings show the title, the lock and the AI mode read-only
    And The Page settings have no Save button

  Scenario: Change the AI mode

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And User opens the Page settings
    And User picks the AI mode "Only my blocks"
    And User saves the Page settings
    Then The Page settings are closed
    And Gaia stored the AI mode "mine" on the doc

  Scenario: A refused AI mode change shows the error and rolls back

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And Gaia refuses changes to the doc with "aiMode must be one of: off, asked, mine, everywhere."
    When User opens that doc
    And User opens the Page settings
    And User picks the AI mode "Everywhere"
    And User saves the Page settings
    Then The Page settings show the error "aiMode must be one of: off, asked, mine, everywhere."
    And The Page settings show the AI mode "When asked"

  Scenario: Delete a doc

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And User opens the Page settings
    And User deletes the doc and confirms
    Then The doc list no longer has "Release plan"
    And The docs index is shown

  Scenario: Cancelling the delete confirm keeps the doc

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And User opens the Page settings
    And User deletes the doc and cancels
    Then The Page settings are open
    And The doc page shows the title "Release plan"

  Scenario: A refused delete shows the error

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And Gaia refuses to delete the doc with "Only the owner can delete this doc."
    When User opens that doc
    And User opens the Page settings
    And User deletes the doc and confirms
    Then The Page settings show the error "Only the owner can delete this doc."

  Scenario: No Delete without delete permission

    Given User_1 has doc.delete permission set to false
    And A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And User opens the Page settings
    Then The Page settings have no Delete button

  Scenario: A reader pauses unprompted suggestions and finds the switch on after reopening

    Given User_1 has doc.update permission set to false
    And A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And User opens the Page settings
    And User switches the unprompted suggestions pause
    Then Gaia stores one opt-out row for the doc
    And The Page settings show the pause note
    When User cancels the Page settings
    And User opens the Page settings
    Then The unprompted suggestions pause is on

  Scenario: Turning the pause off deletes the row

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User_1 paused unprompted suggestions on that doc
    When User opens that doc
    And User opens the Page settings
    Then The unprompted suggestions pause is on
    When User switches the unprompted suggestions pause
    Then Gaia stores no opt-out row for the doc
    And The unprompted suggestions pause is off

  Scenario: A refused pause restores the switch and shows the error

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And Gaia refuses the pause with 422 "You already paused unprompted suggestions on this doc."
    When User opens that doc
    And User opens the Page settings
    And User switches the unprompted suggestions pause
    Then The unprompted suggestions pause is off
    And The Page settings show the pause error "You already paused unprompted suggestions on this doc."

  Scenario: A refused resume restores the switch and shows the error

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And User_1 paused unprompted suggestions on that doc
    And Gaia refuses to resume with 403 "Only the person who paused the suggestions can resume them."
    When User opens that doc
    And User opens the Page settings
    And User switches the unprompted suggestions pause
    Then The unprompted suggestions pause is on
    And The Page settings show the pause error "Only the person who paused the suggestions can resume them."

  Scenario: A failed load shows Retry

    Given Gaia fails to load the pause setting
    And A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And User opens the Page settings
    Then The Page settings offer to retry loading the pause
    When User retries loading the pause
    Then The unprompted suggestions pause is off
