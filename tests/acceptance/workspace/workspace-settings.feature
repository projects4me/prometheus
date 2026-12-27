@setupApplicationTest
Feature: Workspace | Settings

  Background:
    Given There is no pre-existing data
    And project scenario is loaded
    And User_1 is logged in

  Scenario: Settings opens on the Projects and members tab with seven tabs

    Given Workspace ENG exists with 0 projects
    When User visits app/workspace/ENG/settings
    Then The workspace settings show the tabs "overview, projects, environment, agents, integrations, runs, settings"
    And The workspace settings Projects tab is open

  Scenario: The old edit link lands on Settings

    Given Workspace ENG exists with 0 projects
    When User visits app/workspace/edit/ENG
    Then User should be in app/workspace/ENG/settings/delete page

  Scenario: The details are saved from Settings

    Given Workspace ENG exists with 0 projects
    When User navigates to app/workspace/ENG/settings/delete
    And User renames the workspace in Settings to "Platform"
    And User saves the workspace details in Settings
    Then Workspace "Platform" with code "ENG" is stored

  Scenario: The manager is changed from Settings

    Given Workspace ENG exists with 0 projects
    When User navigates to app/workspace/ENG/settings/delete
    And User picks "User_2" as the manager in Settings
    And User saves the workspace details in Settings
    Then Workspace ENG has manager User 2

  Scenario: The Environment tab lists the runtime and the repositories with their base branches

    Given Workspace ENG exists with 1 projects
    And Workspace ENG has environment facts with runtime "talos-1" online
    And Workspace ENG has repositories "api" on "main" and "web" on "dev"
    When User navigates to app/workspace/ENG/settings/environment
    Then The Environment tab shows runtime "talos-1" online and 2 repositories with base branches

  Scenario: The Environment tab shows each repository's Mnemosyne credential and index status

    Given Workspace ENG exists with 1 projects
    And Workspace ENG has repositories "api" on "main" and "web" on "dev" and "docs" on "main"
    And Mnemosyne knows the repositories of workspace ENG as succeeded, missing and failed
    When User navigates to app/workspace/ENG/settings/environment
    Then The Mnemosyne column shows for "api" "Credential set" and "Indexed" and "build succeeded"
    And The Mnemosyne column shows for "web" "No credential" and "Not indexed yet" and "Mnemosyne can't fetch it yet"
    And The Mnemosyne column shows for "docs" "Credential set" and "Last build failed" and "answers use the build of"

  Scenario: A credential is set, replaced and removed from the row menu

    Given Workspace ENG exists with 1 projects
    And Workspace ENG has repositories "api" on "main" and "web" on "dev" and "docs" on "main"
    And Mnemosyne knows the repositories of workspace ENG as succeeded, missing and failed
    When User navigates to app/workspace/ENG/settings/environment
    And User opens the credential menu of "web"
    And User chooses "Set" credential
    And User types the credential "s3cret-token"
    And User saves the credential
    Then The credential dialog is closed and "web" shows "Credential set"
    When User opens the credential menu of "web"
    Then The credential menu of "web" offers "Replace credential" and "Remove credential"
    When User chooses "Remove" credential
    And User confirms the removal
    Then "web" shows "No credential"

  Scenario: A refused credential shows the reason in the dialog

    Given Workspace ENG exists with 1 projects
    And Workspace ENG has repositories "api" on "main" and "web" on "dev" and "docs" on "main"
    And Mnemosyne knows the repositories of workspace ENG as succeeded, missing and failed
    When User navigates to app/workspace/ENG/settings/environment
    And Mnemosyne answers 403
    And User opens the credential menu of "web"
    And User chooses "Set" credential
    And User types the credential "s3cret-token"
    And User saves the credential
    Then The credential dialog shows "Only workspace admins can change credentials."

  Scenario: Without a Mnemosyne URL the column is absent and nothing is requested

    Given Workspace ENG exists with 1 projects
    And Workspace ENG has repositories "api" on "main" and "web" on "dev" and "docs" on "main"
    And Mnemosyne is not configured
    When User navigates to app/workspace/ENG/settings/environment
    Then The Environment tab has no Mnemosyne column and made no Mnemosyne request

  Scenario: A 503 shows Mnemosyne unavailable and Retry loads the status

    Given Workspace ENG exists with 1 projects
    And Workspace ENG has repositories "api" on "main" and "web" on "dev" and "docs" on "main"
    And Mnemosyne knows the repositories of workspace ENG as succeeded, missing and failed
    And Mnemosyne answers 503
    When User navigates to app/workspace/ENG/settings/environment
    Then The Mnemosyne column shows unavailable for 3 repositories
    When Mnemosyne recovers
    And User retries the Mnemosyne status
    Then The Mnemosyne column shows for "api" "Credential set" and "Indexed" and "build succeeded"

  Scenario: A runtime from Settings > Services is bound to the workspace

    Given Workspace ENG exists with 1 projects
    And Service client "talos-9" of kind runtime exists with status "active"
    And Workspace ENG has no runtime bound
    When User navigates to app/workspace/ENG/settings/environment
    And User picks the runtime "talos-9" on the Environment tab
    And User saves the runtime on the Environment tab
    Then Workspace ENG is bound to runtime "talos-9"

  Scenario: The runtime is unbound from the workspace

    Given Workspace ENG exists with 1 projects
    And Workspace ENG has environment facts with runtime "talos-1" online
    When User navigates to app/workspace/ENG/settings/environment
    And User unbinds the runtime on the Environment tab
    Then Workspace ENG has no runtime

  Scenario: Gaia refuses a runtime

    Given Workspace ENG exists with 1 projects
    And Service client "talos-off" of kind runtime exists with status "disabled"
    When User navigates to app/workspace/ENG/settings/environment
    And User picks the runtime "talos-off" on the Environment tab
    And User saves the runtime on the Environment tab
    Then The Environment tab shows the refusal "The runtime is disabled"

  Scenario: The Agents tab lists only this workspace's agents, workflows, tool servers and skills

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has 2 agents, 1 workflows, 0 tool servers and 3 skills, and another workspace has one of each
    When User navigates to app/workspace/ENG/settings/agents
    Then The Agents tab lists 2 agents, 1 workflows, 0 tool servers and 3 skills with links and New buttons

  Scenario: A failing box on the Agents tab doesn't empty the others

    Given Workspace ENG exists with 0 projects
    And Workspace ENG has 2 agents, 1 workflows, 0 tool servers and 3 skills, and another workspace has one of each
    And Gaia fails to list the workspace's skills
    When User navigates to app/workspace/ENG/settings/agents
    Then The Skills box on the Agents tab shows its own error and the Agents box still lists 2 agents

  Scenario: A workspace with projects can't be deleted

    Given Workspace ENG exists with 2 projects
    When User navigates to app/workspace/ENG/settings/delete
    Then The workspace settings delete button is disabled

  Scenario: An empty workspace is deleted after confirmation

    Given Workspace EMPTY exists with 0 projects
    When User navigates to app/workspace/EMPTY/settings/delete
    And User confirms deleting the workspace in Settings
    Then Workspace EMPTY is deleted and the workspaces list is shown

  Scenario: The Member Projects table lists the projects with four columns

    Given Workspace ENG exists with 2 projects
    When User navigates to app/workspace/ENG/settings/projects
    Then The Member Projects table lists 2 projects with the four columns

  Scenario: The Members table lists each person once with the sharing callout

    Given Workspace ENG exists with 2 projects
    And User 1 is a member of 2 projects of workspace ENG
    When User navigates to app/workspace/ENG/settings/projects
    Then The Members table lists 1 person with the sharing callout for 2 projects

  Scenario: A person invited from the Members box joins all the projects

    Given Workspace ENG exists with 2 projects
    When User navigates to app/workspace/ENG/settings/projects
    And User opens the Invite member dialog
    And User chooses the person "User_1" in the Invite member dialog
    Then The Invite member dialog says they join all 2 projects
    When User confirms the Invite member dialog
    Then The Members table lists "User_1" once with 2 of 2 projects

  Scenario: A member is removed from all the projects and their open issues are handed over

    Given Workspace ENG exists with 2 projects
    And User 1 is a member of 2 projects of workspace ENG
    And User 2 is a member of 2 projects of workspace ENG
    And User 2 has 2 open issues in workspace ENG
    When User navigates to app/workspace/ENG/settings/projects
    And User opens the Remove member dialog of "User_2"
    Then The Remove member dialog lists 2 open issues
    When User chooses "User_1" as the assignee of all issues in the Remove member dialog
    And User confirms the Remove member dialog
    Then The Members table no longer lists "User_2"
    And User 2 has no memberships in workspace ENG
    And The open issues of workspace ENG are assigned to User 1

  Scenario: A project joins the workspace from the Add project dialog

    Given Workspace ENG exists with 1 projects
    And Project "Loner" exists outside workspace ENG
    And User 1 is a member of 1 projects of workspace ENG
    When User navigates to app/workspace/ENG/settings/projects
    And User opens the Add project dialog
    And User chooses the project "Loner" in the Add project dialog
    Then The Add project dialog shows the sharing and the environment
    When User confirms the Add project dialog
    Then The Member Projects table lists 2 projects with the four columns

  Scenario: Gaia refusal is shown in the Add project dialog

    Given Workspace ENG exists with 1 projects
    And Project "Loner" exists outside workspace ENG
    And Gaia refuses to move projects with "Work is in progress"
    When User navigates to app/workspace/ENG/settings/projects
    And User opens the Add project dialog
    And User chooses the project "Loner" in the Add project dialog
    And User confirms the Add project dialog
    Then The Add project dialog shows the error "Work is in progress"

  Scenario: A project moves out of the workspace to a new workspace

    Given Workspace ENG exists with 2 projects
    When User navigates to app/workspace/ENG/settings/projects
    And User opens the Move project out dialog of the first project
    And User confirms the Move project out dialog
    Then The Move project out dialog is closed
    And The Member Projects table lists 1 projects with the four columns

  Scenario: Gaia refuses to move out a project with work in progress

    Given Workspace ENG exists with 1 projects
    And The first project of workspace ENG has 1 runs in progress
    And Gaia refuses to move projects with "Work is in progress"
    When User navigates to app/workspace/ENG/settings/projects
    And User opens the Move project out dialog of the first project
    Then The Move project out dialog warns of 1 runs in progress
    When User confirms the Move project out dialog
    Then The Move project out dialog shows the error "Work is in progress"

  Scenario: Member Projects still lists its projects when the members request fails

    Given Workspace ENG exists with 2 projects
    And Gaia refuses the workspace members with "Access denied to workspacemember"
    When User navigates to app/workspace/ENG/settings/projects
    Then The Member Projects table lists 2 projects with the four columns
    And The Members box shows the error "Access denied to workspacemember"

  Scenario: Members still lists its rows when the projects request fails

    Given Workspace ENG exists with 2 projects
    And User 1 is a member of 2 projects of workspace ENG
    And Gaia refuses the workspace projects with "Access denied to project"
    When User navigates to app/workspace/ENG/settings/projects
    Then The Member Projects box shows the error "Access denied to project"
    And The Members box lists 1 rows
