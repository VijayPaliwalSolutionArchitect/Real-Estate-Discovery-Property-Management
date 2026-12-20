using PropSphere.Api.Domain;
using Xunit;

namespace PropSphere.Api.Tests;

/// <summary>
/// Phase 2 property/invariant tests (TST-02, QA-10, QA-13, ACC-01, MNT-03).
/// </summary>
public sealed class PmsLedgerTests
{
    [Fact]
    public void MidMonthMoveIn_ProratesToThePaisa()
    {
        // April has 30 days; move-in on April 16 = 15 billable days = half of 30,000 = 15,000.00
        var prorated = RentMath.ProrateMonthlyRent(30000m, new DateOnly(2026, 4, 16));
        Assert.Equal(15000.00m, prorated);
    }

    [Fact]
    public void PaymentWaterfall_AllocatesFeesThenLateThenPrincipal()
    {
        var (taxPaid, latePaid, principalPaid, credit) = RentMath.AllocateWaterfall(
            paymentAmount: 2500m,
            taxDue: 500m,
            lateFeeDue: 1000m,
            principalDue: 10000m);

        Assert.Equal(500m, taxPaid);
        Assert.Equal(1000m, latePaid);
        Assert.Equal(1000m, principalPaid);
        Assert.Equal(0m, credit);
    }

    [Fact]
    public void DoubleEntryJournal_MustBalanceToZero()
    {
        var journalId = Guid.NewGuid();
        var orgId = Guid.NewGuid();
        var refId = Guid.NewGuid();

        var balanced = new[]
        {
            new LedgerEntry { OrgId = orgId, JournalId = journalId, AccountCode = "1200_AR_RENT", Debit = 44000m, Credit = 0m, ReferenceType = "Invoice", ReferenceId = refId },
            new LedgerEntry { OrgId = orgId, JournalId = journalId, AccountCode = "4000_RENT_INCOME", Debit = 0m, Credit = 44000m, ReferenceType = "Invoice", ReferenceId = refId }
        };

        Assert.True(RentMath.IsTrialBalanceZero(balanced));
    }

    [Fact]
    public void VendorWithExpiredCoi_CannotBeAssigned()
    {
        var vendor = new Vendor
        {
            OrgId = Guid.NewGuid(),
            Name = "QuickFix Plumbing",
            Trade = "PLUMBING",
            CoiExpiresAt = DateTimeOffset.UtcNow.AddDays(-1)
        };

        Assert.False(vendor.CanBeAssigned(DateTimeOffset.UtcNow));
    }
}
