@setupApplicationTest
@setupDocCollabFake
Feature: Docs | Ask Clio and Review

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1
    And A doc "Release plan" with the content "<p>One.</p><p>Two.</p><p>Three.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p data-block-id='aaaaaaaaaaaa'>One.</p><p data-block-id='bbbbbbbbbbbb'>Two.</p><p data-block-id='cccccccccccc'>Three.</p>"
    And The paper shows the editor, editable

  Scenario: Ask with a selection sends the block ids of the selected blocks

    Given User selects the text of the blocks "One" to "Two"
    When User opens Ask Clio
    And The Ask Clio popover is titled "Ask Clio about 2 selected blocks"
    Then Ask cannot be sent while the prompt is empty
    When User types the prompt "Make it shorter"
    And User sends the prompt
    Then Gaia holds one Docassist of kind "ask" with the prompt "Make it shorter" and the blocks "aaaaaaaaaaaa,bbbbbbbbbbbb"
    And The Ask Clio popover is closed

  Scenario: Ask with no selection is about the whole doc

    Given User places the cursor in the editor
    When User opens Ask Clio
    And The Ask Clio popover is titled "Ask Clio about the whole doc"
    When User types the prompt "Check the tone"
    And User sends the prompt
    Then Gaia holds one Docassist of kind "ask" with the prompt "Check the tone" and no blocks
    And The Ask Clio popover is closed

  Scenario: Review sends kind review without a prompt

    When User chooses Review
    Then Gaia holds one Docassist of kind "review" with no prompt and no blocks
    And The page shows no refusal

  Scenario: A refused request with user_rate shows one readable message at the toolbar

    Given Clio answers requests with the scenario "user_rate"
    When User opens Ask Clio
    And User types the prompt "Make it shorter"
    And User sends the prompt
    Then The refusal at the toolbar says "You have reached your limit of 10 Clio requests for now. Try again later."
    And The Ask Clio popover is closed

  Scenario: A refused request with project_rate shows one readable message at the toolbar

    Given Clio answers requests with the scenario "project_rate"
    When User opens Ask Clio
    And User types the prompt "Make it shorter"
    And User sends the prompt
    Then The refusal at the toolbar says "This project has reached its limit of 10 Clio requests for now. Try again later."
    And The Ask Clio popover is closed

  Scenario: A refused request with user_budget shows one readable message at the toolbar

    Given Clio answers requests with the scenario "user_budget"
    When User opens Ask Clio
    And User types the prompt "Make it shorter"
    And User sends the prompt
    Then The refusal at the toolbar says "You have used your Clio budget of 10. Try again when it renews."
    And The Ask Clio popover is closed

  Scenario: A refused request with project_budget shows one readable message at the toolbar

    Given Clio answers requests with the scenario "project_budget"
    When User opens Ask Clio
    And User types the prompt "Make it shorter"
    And User sends the prompt
    Then The refusal at the toolbar says "This project has used its Clio budget of 10. Try again when it renews."
    And The Ask Clio popover is closed

  Scenario: A refused request with ai_disabled shows one readable message at the toolbar

    Given Clio answers requests with the scenario "ai_disabled"
    When User opens Ask Clio
    And User types the prompt "Make it shorter"
    And User sends the prompt
    Then The refusal at the toolbar says "AI is off for this project"
    And The Ask Clio popover is closed

  Scenario: A refused request with ai_mode_off shows one readable message at the toolbar

    Given Clio answers requests with the scenario "ai_mode_off"
    When User chooses Review
    Then The refusal at the toolbar says "AI is off for this doc."

  Scenario: A refused request with doc_locked shows one readable message at the toolbar

    Given Clio answers requests with the scenario "doc_locked"
    When User opens Ask Clio
    And User types the prompt "Make it shorter"
    And User sends the prompt
    Then The refusal at the toolbar says "The doc is locked, so Clio can't work on it."
    And The Ask Clio popover is closed

  Scenario: A refused request with ares_unavailable shows one readable message at the toolbar

    Given Clio answers requests with the scenario "ares_unavailable"
    When User opens Ask Clio
    And User types the prompt "Make it shorter"
    And User sends the prompt
    Then The refusal at the toolbar says "Clio is not available right now. Try again in a moment."
    And The Ask Clio popover is closed

  Scenario: A refused request with ares_refused shows one readable message at the toolbar

    Given Clio answers requests with the scenario "ares_refused"
    When User opens Ask Clio
    And User types the prompt "Make it shorter"
    And User sends the prompt
    Then The refusal at the toolbar says "Clio could not take this request. Try again in a moment."
    And The Ask Clio popover is closed

  Scenario: Ask and Review are disabled when the doc's AI mode is off, and come back when it changes

    When User opens the Page settings
    And User picks the AI mode "Off"
    And User saves the Page settings
    Then Ask Clio and Review are disabled
    When User opens the Page settings
    And User picks the AI mode "When asked"
    And User saves the Page settings
    Then Ask Clio and Review are enabled
