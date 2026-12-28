**From:** Victoria Hughes, Group Reporting Manager, Maple Orbit Group (fictional)
**To:** Analytics
**Subject:** Optional stretch task: intercompany balances and translation difference

Hi,

This is optional and does not change the required 2026-12 consolidation.
In advanced_trial_balances.csv the amounts are signed (debits positive, credits negative), so each entity's trial balance adds up to zero in its own currency.
Translate balance sheet accounts (BS) at the closing rate, P&L accounts (PL) at the average rate and share capital (EQ) at the historical rate (local / rate; round each entity-account to cents).
After translation an entity's trial balance no longer adds up to zero; post the difference to 3900 Translation difference (CTA) so that it does: CTA = -(sum of the entity's translated amounts).
Then eliminate the intercompany receivable (1500) against the intercompany payable (2500).
If they don't offset exactly, eliminate the smaller amount from both sides and report the difference as an intercompany balance mismatch (receivable minus payable, using the payable as a positive amount).

Thanks,
Victoria
