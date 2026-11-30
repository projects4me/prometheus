import steps from '../steps';
import { click } from '@ember/test-helpers';

export const given = function () {
    return [
        {
            "User_$userId account status is $accountStatus": (assert) => async function (userId, accountStatus) {
                let user = server.schema.users.find(parseInt(userId));
                user.update({ accountStatus: accountStatus });
                assert.equal(user.accountStatus, accountStatus);
            }
        }
    ];
}

export const when = function () {
    return [
        {
            "User update account status of all users to $accountStatus": () => async function () {
                let massCheckBox = document.querySelector('[data-test-data-table] [data-quick-list-select-all]');

                await click(massCheckBox);

                await click(document.querySelector('.user-mass-actions [data-input-type="switch"]'));
            }
        }
    ];
}

export const then = function () {
    return [
        {
            "Account status of all users are set to $accountStatus": (assert) => async function (accountStatus) {
                let userStatusEls = document.querySelectorAll('tbody > tr [data-user-field="account-status"]');

                userStatusEls.forEach((userStatusEl) => {
                    assert.strictEqual(userStatusEl.querySelector('input[type="checkbox"]').checked, accountStatus === 'active');
                });
            }
        }
    ];
}

export default function (assert) {
    return steps(assert);
}
