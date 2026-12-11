@setupApplicationTest
@setupDocCollabFake
Feature: Docs | Status of my Clio requests

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1
    And Clio status is polled every 50 ms
    And A doc "Release plan" with the content "<p>One.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p data-block-id='aaaaaaaaaaaa'>One.</p>"
    And The paper shows the editor, editable

  Scenario: An Ask goes from queued to running to done

    When User opens Ask Clio
    And User types the prompt "Make it shorter"
    And User sends the prompt
    Then The status chip is "open" and says "Ask: Clio is working…"
    And The status chip has no dismiss button
    When Clio moves the request to "running"
    Then The status chip is "open" and says "Ask: Clio is working…"
    When Clio moves the request to "done"
    Then The status chip is "done" and says "Ask done"
    When User dismisses the status chip
    Then The toolbar shows no status chip

  Scenario: A Review that finishes shows its suggestion count

    When User chooses Review
    Then The status chip is "open" and says "Review: Clio is working…"
    When Clio moves the request to "done"
    Then The status chip is "done" and says "Review done, no suggestions"

  Scenario: A failed request shows a readable reason

    When User chooses Review
    And Clio fails the request with the reason "something_odd"
    Then The status chip is "failed" and says "Review failed: Clio could not finish this request."

  Scenario: A stopped request shows stopped

    When User chooses Review
    And Clio moves the request to "stopped"
    Then The status chip is "stopped" and says "Review stopped"

  Scenario: A reload during an open request shows its chip again

    When User chooses Review
    And User reloads the doc
    And The collab connection is connected
    And The collab server syncs the content "<p data-block-id='aaaaaaaaaaaa'>One.</p>"
    Then The status chip is "open" and says "Review: Clio is working…"
    And Clio status polling stops
