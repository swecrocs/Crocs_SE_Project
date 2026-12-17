describe('Sign-up to login navigation', () => {
  it('should switch to login when the login button is clicked', () => {
    // the old address opens the sign-up pop-up
    cy.visit('/registration');
    cy.contains('Join The Grid');

    cy.get('[data-test="login-button"]').click();

    cy.url().should('include', 'auth=login');
    cy.contains('Welcome back');
  });
});
