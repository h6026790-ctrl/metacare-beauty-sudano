# Account credentials request

## Findings
Three accounts exist:

| Name | Phone | Role |
|---|---|---|
| System Administrator | +249912345678 | admin |
| موظف خدمة عملاء | +249123456789 | staff |
| mhd2 | +249100933732 | staff |

Passwords cannot be retrieved. They are stored only as one-way hashes, so nobody (including me) can read the current password. This is a deliberate security property.

## Proposed action (needs your approval)
Set a new temporary password for each of the three accounts, using the backend admin API (no code changes):
1. Generate a strong random temporary password per account.
2. Update each account's password.
3. Show you the three phone + new password pairs once, in chat.
4. Recommend changing them after the first sign-in.

Existing sessions may be signed out. No other data is touched.

## Alternative
If you only want to recover one account, tell me which one and I will reset only that one.
