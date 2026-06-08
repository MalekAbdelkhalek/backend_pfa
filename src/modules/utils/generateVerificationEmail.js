//changed
const generateVerificationEmail = (code, purpose) => {
  let title = "Code de vérification";
  let intro = "Voici votre code de vérification :";
  let disclaimer = "Ce code expirera dans 5 minutes.";

  if (purpose === "signup") {
    title = "Finalisez votre inscription";
    intro =
      "Merci de vous être inscrit sur notre plateforme. Utilisez le code ci-dessous pour finaliser l'inscription :";
  } else if (purpose === "login") {
    title = "Connexion sécurisée";
    intro =
      "Vous tentez de vous connecter à votre compte. Veuillez utiliser ce code pour poursuivre :";
    disclaimer +=
      "<br>Si vous n'avez pas initié cette demande, ignorez cet email.";
  } else if (purpose === "reset") {
    title = "Réinitialisation de mot de passe";
    intro =
      "Utilisez le code ci-dessous pour réinitialiser votre mot de passe :";
    disclaimer +=
      "<br>Si vous n'avez pas demandé de réinitialisation, ignorez cet email.";
  }

  return `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px; background-color: #f9f9f9;">
    <div style="text-align: center; padding-bottom: 20px;">
      <h2 style="color: #2c3e50;">${title}</h2>
      <p style="color: #555; font-size: 16px;">${intro}</p>
      <div style="font-size: 28px; font-weight: bold; color: #1abc9c; margin: 20px 0;">
        ${code}
      </div>
      <p style="font-size: 14px; color: #888;">${disclaimer}</p>
    </div>
    <div style="text-align: center; font-size: 12px; color: #aaa; margin-top: 30px;">
      <p>© ${new Date().getFullYear()} EyeWay. Tous droits réservés.</p>
    </div>
  </div>
  `;
};

export default generateVerificationEmail;