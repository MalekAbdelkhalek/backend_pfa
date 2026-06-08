//chnaged
const generateWelcomeEmail = (firstName, lastName, role) => {
  let roleText = "";
  switch (role) {
    case "driver":
      roleText = "chauffeur";
      break;
    case "sender":
      roleText = "expéditeur";
      break;
    case "client":
      roleText = "client";
      break;
    case "admin":
      roleText = "administrateur";
      break;
    default:
      roleText = "membre";
  }

  return `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px; background-color: #f9f9f9;">

    <div style="text-align: center; padding-bottom: 20px;">
      <h2 style="color: #2c3e50;">Bienvenue sur EyeWay !</h2>
      
      <p style="color: #555; font-size: 16px;">
        Bonjour ${firstName} ${lastName},
      </p>

      <p style="color: #555; font-size: 16px;">
        Vous avez été ajouté à notre plateforme en tant que <strong>${roleText}</strong>.
      </p>

      <div style="margin: 25px 0;">
        <span style="display: inline-block; padding: 12px 25px; font-size: 16px; font-weight: bold; color: white; background-color: #1abc9c; border-radius: 6px;">
          ✔ Bienvenue !
        </span>
      </div>

      <p style="font-size: 14px; color: #777;">
        Vous pouvez maintenant vous connecter à votre compte et accéder à toutes les fonctionnalités disponibles pour votre rôle.
      </p>

      <p style="font-size: 14px; color: #777;">
        Merci de rejoindre EyeWay !
      </p>
    </div>

    <div style="text-align: center; font-size: 12px; color: #aaa; margin-top: 30px;">
      <p>© ${new Date().getFullYear()} EyeWay. Tous droits réservés.</p>
    </div>

  </div>
  `;
};

export default generateWelcomeEmail;