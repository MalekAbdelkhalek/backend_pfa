import authService from "../services/auth.service.js";

// 🔹 Signup request
const signupRequest = async (req, res) => {
  try {
    const payload = {
      ...req.body,
      profilePicture: req.files?.profilePicture?.[0]?.path,
      identityDocument: req.files?.identityDocument?.[0]?.path
    };

    const result = await authService.signupRequest(payload);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// 🔹 Signup verify
const signupVerify = async (req, res) => {
  try {
    const { email, code, mobile } = req.body;

    const { accessToken, refreshToken } = await authService.signupVerify(email, code);

    if (mobile) {
      // Mobile clients expect tokens in JSON
      return res.status(200).json({ message: "Signup successful", accessToken, refreshToken });
    }

    // Web clients: set httpOnly cookies
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: true
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: true
    });

    res.status(200).json({ message: "Signup successful" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// 🔹 Login
const login = async (req, res) => {
  try {
    const { email, phoneNumber, password, mobile } = req.body;

    const { accessToken, refreshToken } = await authService.login({
      email,
      phoneNumber,
      password
    });

    if (mobile) {
      // Mobile clients: return tokens in JSON
      return res.status(200).json({
        message: "Login successful",
        accessToken,
        refreshToken
      });
    }

    // Web clients: store tokens in httpOnly cookies
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: true
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: true
    });

    res.status(200).json({ message: "Login successful" });

  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// 🔹 Refresh token
const refreshToken = async (req, res) => {
  try {
    const cookieToken = req?.cookies?.refreshToken;

    const authHeader = req?.headers?.authorization || "";
    const bearerToken = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;

    const bodyToken = req?.body?.refreshToken;
    const headerToken = req?.headers?.["x-refresh-token"];

    const incomingRefreshToken = cookieToken || bearerToken || bodyToken || headerToken;
    const mobile = req?.body?.mobile;

    const newTokens = await authService.refreshAccessToken(incomingRefreshToken);

    if (mobile) {
      return res.status(200).json({
        message: "Access token refreshed",
        accessToken: newTokens.accessToken,
        refreshToken: newTokens.refreshToken
      });
    }

    res.cookie("accessToken", newTokens.accessToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: true
    });

    res.cookie("refreshToken", newTokens.refreshToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: true
    });

    res.status(200).json({ message: "Access token refreshed" });
  } catch (error) {
    res.status(401).json({ message: error.message });
  }
};

// 🔹 Logout
const logout = async (req, res) => {
  try {
    await authService.logout(req);

    res.clearCookie("accessToken");
    res.clearCookie("refreshToken");

    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};


export default {
  signupRequest,
  signupVerify,
  login,
  refreshToken,
  logout
};