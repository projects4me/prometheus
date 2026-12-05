@setupApplicationTest
@setupDocCollabFake
Feature: Docs | Clio's review notes

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1
    And Clio status is polled every 50 ms
    And A doc "Release plan" with the content "<p>The roles are listed below.</p><p>An Actor approves.</p>" and no tags
    When User opens that doc
    And The collab connection is connected
    And The collab server syncs the content "<p data-block-id='aaaaaaaaaaaa'>The roles are listed below.</p><p data-block-id='bbbbbbbbbbbb'>An Actor approves.</p>"
    And The paper shows the editor, editable

  Scenario: A doc without notes has an empty list

    Then The Review notes button says "Review notes"
    When User opens Review notes
    Then The Review notes list is empty

  Scenario: An open note marks its block and quote, and shows in the list

    Given Clio wrote the "warning" note "n_aaaaaaaaaaaa" "The sentence promises a list but nothing follows it." on the block "aaaaaaaaaaaa" quoting 4 to 9
    And Clio wrote the "info" note "n_bbbbbbbbbbbb" "'Actor' is not defined." on the block "bbbbbbbbbbbb"
    Then The paper marks the block "aaaaaaaaaaaa" as "warning"
    And The paper underlines "roles" for the note "n_aaaaaaaaaaaa"
    And The paper marks the block "bbbbbbbbbbbb" as "info"
    And The Review notes button says "Review notes (2)"
    When User opens Review notes
    Then The "open" notes are "n_aaaaaaaaaaaa, n_bbbbbbbbbbbb"
    And The note "n_aaaaaaaaaaaa" says "The sentence promises a list but nothing follows it." by "Clio"

  Scenario: Clicking the quoted text opens the list with the note selected

    Given Clio wrote the "warning" note "n_aaaaaaaaaaaa" "The sentence promises a list but nothing follows it." on the block "aaaaaaaaaaaa" quoting 4 to 9
    When User clicks the quoted text of the note "n_aaaaaaaaaaaa"
    Then The Review notes pane is open
    And The note "n_aaaaaaaaaaaa" is selected

  Scenario: Resolving and dismissing notes moves them to the closed group and removes their markers

    Given Clio wrote the "warning" note "n_aaaaaaaaaaaa" "The sentence promises a list but nothing follows it." on the block "aaaaaaaaaaaa" quoting 4 to 9
    And Clio wrote the "info" note "n_bbbbbbbbbbbb" "'Actor' is not defined." on the block "bbbbbbbbbbbb"
    When User opens Review notes
    And User resolves the note "n_aaaaaaaaaaaa"
    And User dismisses the note "n_bbbbbbbbbbbb"
    Then The note "n_aaaaaaaaaaaa" is "resolved" in the doc
    And The note "n_bbbbbbbbbbbb" is "dismissed" in the doc
    And The list has no "open" notes
    And The "closed" notes are "n_aaaaaaaaaaaa, n_bbbbbbbbbbbb"
    And The paper shows no note markers
    And The Review notes button says "Review notes"

  Scenario: An orphaned note is listed on its own and can be cleared

    Given Clio wrote the orphaned note "n_cccccccccccc" "The table repeats the Access section."
    Then The paper shows no note markers
    And The Review notes button says "Review notes (1)"
    When User opens Review notes
    Then The "orphaned" notes are "n_cccccccccccc"
    When User clears the note "n_cccccccccccc"
    Then The note "n_cccccccccccc" is "dismissed" in the doc
    And The list has no "orphaned" notes
    And The "closed" notes are "n_cccccccccccc"

  Scenario: A finished Review with notes says so and opens the list

    When User chooses Review
    And Clio wrote the "info" note "n_bbbbbbbbbbbb" "'Actor' is not defined." on the block "bbbbbbbbbbbb" for the Review
    And Clio moves the request to "done"
    Then The status chip is "done" and says "Review done, no suggestions, 1 note Show notes"
    When User chooses Show notes on the status chip
    Then The Review notes pane is open
    And The "open" notes are "n_bbbbbbbbbbbb"
