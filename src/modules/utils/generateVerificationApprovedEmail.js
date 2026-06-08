const generateVerificationApprovedEmail = (firstName, lastName, role) => {
  let title = "Compte vérifié";
  let intro = "Votre compte a été vérifié avec succès.";

  if (role === "driver") {
    title = "Compte Chauffeur Vérifié";
    intro =
      "Bonne nouvelle ! Votre compte chauffeur a été vérifié par notre équipe. Vous pouvez maintenant commencer à accepter et effectuer des livraisons sur la plateforme.";
  } else if (role === "sender") {
    title = "Compte Expéditeur Vérifié";
    intro =
      "Bonne nouvelle ! Votre compte expéditeur a été vérifié par notre équipe. Vous pouvez maintenant créer et envoyer des commandes via notre plateforme.";
  }

  return `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px; background-color: #f9f9f9;">
    
    <div style="text-align: center; padding-bottom: 20px;">
      <h2 style="color: #2c3e50;">${title}</h2>
      
      <p style="color: #555; font-size: 16px;">
        Bonjour ${firstName} ${lastName},
      </p>

      <p style="color: #555; font-size: 16px;">
        ${intro}
      </p>

      <div style="margin: 25px 0;">
        <span style="display: inline-block; padding: 12px 25px; font-size: 16px; font-weight: bold; color: white; background-color: #1abc9c; border-radius: 6px;">
          ✔ Compte Vérifié
        </span>
      </div>

      <p style="font-size: 14px; color: #777;">
        Vous pouvez maintenant vous connecter à votre compte et profiter de toutes les fonctionnalités disponibles.
      </p>

      <p style="font-size: 14px; color: #777;">
        Merci de faire confiance à notre plateforme.
      </p>
    </div>

    <div style="text-align: center; font-size: 12px; color: #aaa; margin-top: 30px;">
      <p>© ${new Date().getFullYear()} EyeWay. Tous droits réservés.</p>
    </div>

  </div>
  `;
};

export default generateVerificationApprovedEmail;