@setupApplicationTest
@widescreen
Feature: Role | render permissions

  Scenario: Render and check all of the permissions against the given role

    Given There is no pre-existing data
    And default scenario is loaded
    And There are 10 roles in system
    And There are catalog permissions for role 2
    And There are 10 projects in system
    And There are 10 userroles for role 2
    And User_1 is logged in
    When User opens the roles page
    And User selects role 2
    Then There are 4 action permissions for issue module
    And There are 6 field permissions for issue module

  Scenario: Permissions without a stored row show what applies in permissive mode

    Given There is no pre-existing data
    And default scenario is loaded
    And There are 10 roles in system
    And There are 10 projects in system
    And User_1 is logged in
    When User opens the roles page
    And User selects role 2
    Then Action permission issue.delete shows Allow
    And Action permission project.get shows All
    And Field subject shows Write + Read

  Scenario: Permissions without a stored row show None in restrictive mode

    Given There is no pre-existing data
    And default scenario is loaded
    And ACL resolution mode is restrictive
    And There are 10 roles in system
    And There are 10 projects in system
    And User_1 is logged in
    When User opens the roles page
    And User selects role 2
    Then Action permission issue.delete shows None
    And Action permission project.get shows None
    And Field subject shows None

  Scenario: Stored numeric denies from Gaia show None in permissive mode

    Given There is no pre-existing data
    And default scenario is loaded
    And There are 10 roles in system
    And There are 10 projects in system
    And Gaia returns numeric denies for role 2
    And User_1 is logged in
    When User opens the roles page
    And User selects role 2
    Then Action permission issue.delete shows None
    And Action permission project.get shows All
