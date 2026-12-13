@setupApplicationTest
Feature: Breadcrumb | breadcrumb functionality

  Scenario: Breadcrumb builds correct trail for nested routes
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    When User navigates to app/project/project_1/issue
    Then Breadcrumb should be displayed
    And Breadcrumb should have 1 items
    And Breadcrumb item 0 should be "Issues"
    And Breadcrumb item 0 should not be linkable
    And Breadcrumb item 0 should have active class

  Scenario: Breadcrumb handles nested routes with multiple route parameters
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    And Project has issue with number "123"
    And There is custom callback for issue
    When User navigates to app/project/project_1/issue/edit/123
    Then Breadcrumb should be displayed
    And Breadcrumb should have 3 items
    And Breadcrumb item 0 should be "Issues"
    And Breadcrumb item 1 should be "#123"
    And Breadcrumb item 2 should be "Edit Issue"
    And Breadcrumb item 2 should not be linkable
    And Breadcrumb item 2 should have active class

  Scenario: Breadcrumb displays translated text for route labels
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    When User navigates to app/project/project_1/wiki
    Then Breadcrumb should be displayed
    And Breadcrumb should have 1 items
    And Breadcrumb item 0 should be "Wiki"
    And Breadcrumb item 0 should not be linkable
    And Breadcrumb item 0 should have active class

  Scenario: Breadcrumb links navigate correctly to parent routes
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    And Project has issue with number "123"
    And There is custom callback for issue
    When User navigates to app/project/project_1/issue/123
    Then Breadcrumb should be displayed
    When User clicks on "Issues" breadcrumb
    Then User should be in app/project/project_1/issue page

  Scenario: Breadcrumb displays correctly for the user create route
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    When User navigates to app/user/create
    Then Breadcrumb should be displayed
    And Breadcrumb should have 2 items
    And Breadcrumb item 0 should be "Users"
    And Breadcrumb item 0 should be linkable
    And Breadcrumb item 1 should be "Create User"
    And Breadcrumb item 1 should not be linkable
    And Breadcrumb item 1 should have active class

  Scenario: Breadcrumb displays correctly for create routes
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    When User navigates to app/project/project_1/issue/create
    Then Breadcrumb should be displayed
    And Breadcrumb should have 2 items
    And Breadcrumb item 1 should be "Create Issue"
    And Breadcrumb item 1 should not be linkable
    And Breadcrumb item 1 should have active class

  Scenario: Breadcrumb items have correct linkable state
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    And Project has issue with number "123"
    And There is custom callback for issue
    When User navigates to app/project/project_1/issue/123
    Then Breadcrumb should be displayed
    And Breadcrumb should have 2 items
    And Breadcrumb item 0 should be linkable
    And Breadcrumb item 1 should not be linkable

  Scenario: Breadcrumb has no root crumb and no icons
    Given There is no pre-existing data
    And default scenario is loaded
    And User_4 is logged in
    And User_4 selects Project 1
    When User navigates to app/project/project_1/issue
    Then Breadcrumb should be displayed
    And Breadcrumb should have no icons
