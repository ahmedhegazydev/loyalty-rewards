// Full journey in a real browser against the real API and database.
describe('loyalty rewards', () => {
  const id = Date.now();
  const email = `e2e-${id}@example.com`;
  const bigReceipt = `E2E-${id}-1`;

  it('lets a customer earn points and a coupon, and an admin redeem it', () => {
    // Register
    cy.visit('/register');
    cy.get('[data-cy=name]').type('E2E Customer');
    cy.get('[data-cy=email]').type(email);
    cy.get('[data-cy=password]').type('password123');
    cy.get('[data-cy=submit]').click();
    cy.get('[data-cy=points]').should('have.text', '0');

    // 1050 EGP = 105 points → one coupon, 5 points left
    cy.get('[data-cy=receipt]').type(bigReceipt);
    cy.get('[data-cy=amount]').type('1050');
    cy.get('[data-cy=add-receipt]').click();
    cy.get('[data-cy=success]').should('contain', '+105 points').and('contain', 'new coupon');
    cy.get('[data-cy=points]').should('have.text', '5');
    cy.get('[data-cy=coupons] li').should('have.length', 1);
    cy.get('[data-cy=receipts] tbody tr').should('have.length', 1);

    // Same receipt again is refused
    cy.get('[data-cy=receipt]').type(bigReceipt);
    cy.get('[data-cy=amount]').type('1050');
    cy.get('[data-cy=add-receipt]').click();
    cy.get('[data-cy=error]').should('contain', 'already used');
    cy.get('[data-cy=points]').should('have.text', '5');

    // Admin redeems the coupon once
    cy.get('[data-cy=coupons] code')
      .invoke('text')
      .then((code) => {
        cy.get('[data-cy=logout]').click();
        cy.visit('/login');
        // cy.env keeps the password out of the browser until it is used.
        cy.env(['adminEmail', 'adminPassword']).then(({ adminEmail, adminPassword }) => {
          cy.get('[data-cy=email]').type(adminEmail);
          cy.get('[data-cy=password]').type(adminPassword, { log: false });
        });
        cy.get('[data-cy=submit]').click();
        cy.contains('a', 'Admin').click();
        cy.get('[data-cy=users]').should('contain', email);

        cy.get('[data-cy=coupon-code]').type(code);
        cy.get('[data-cy=redeem]').click();
        cy.get('[data-cy=redeemed]').should('contain', '10%');

        cy.get('[data-cy=coupon-code]').type(code);
        cy.get('[data-cy=redeem]').click();
        cy.get('[data-cy=error]').should('contain', 'already used');
      });
  });

  it('keeps logged-out users away from the dashboard', () => {
    cy.visit('/');
    cy.location('pathname').should('eq', '/login');
  });
});
