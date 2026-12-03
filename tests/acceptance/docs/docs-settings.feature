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

  Scenario: No Page actions without update permission

    Given User_1 has doc.update permission set to false
    And A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    Then The doc page has no Page actions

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
