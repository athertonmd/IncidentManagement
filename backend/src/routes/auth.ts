import { Router } from 'express';
import type { Request, Response } from 'express';
import {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
  AuthFlowType,
} from '@aws-sdk/client-cognito-identity-provider';

const router = Router();

const cognitoClient = new CognitoIdentityProviderClient({
  region: process.env.COGNITO_REGION ?? 'us-east-1',
});

const CLIENT_ID = process.env.COGNITO_CLIENT_ID ?? '';

// POST /auth/login — proxy Cognito USER_PASSWORD_AUTH
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body as { username?: string; password?: string };

  if (!username || !password) {
    res.status(400).json({ code: 'BAD_REQUEST', message: 'username and password are required' });
    return;
  }

  try {
    const command = new InitiateAuthCommand({
      AuthFlow: AuthFlowType.USER_PASSWORD_AUTH,
      ClientId: CLIENT_ID,
      AuthParameters: {
        USERNAME: username,
        PASSWORD: password,
      },
    });

    const result = await cognitoClient.send(command);

    if (!result.AuthenticationResult) {
      // Cognito may require a challenge (e.g. NEW_PASSWORD_REQUIRED) — treat as auth failure for now
      res.status(401).json({ code: 'UNAUTHORIZED', message: 'Authentication failed' });
      return;
    }

    res.json({
      accessToken: result.AuthenticationResult.AccessToken,
      idToken: result.AuthenticationResult.IdToken,
      refreshToken: result.AuthenticationResult.RefreshToken,
      expiresIn: result.AuthenticationResult.ExpiresIn,
    });
  } catch {
    // Do not reveal which field is wrong (Requirement 1.2)
    res.status(401).json({ code: 'UNAUTHORIZED', message: 'Invalid credentials' });
  }
});

// POST /auth/refresh — proxy Cognito REFRESH_TOKEN_AUTH
router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  const { refreshToken } = req.body as { refreshToken?: string };

  if (!refreshToken) {
    res.status(400).json({ code: 'BAD_REQUEST', message: 'refreshToken is required' });
    return;
  }

  try {
    const command = new InitiateAuthCommand({
      AuthFlow: AuthFlowType.REFRESH_TOKEN_AUTH,
      ClientId: CLIENT_ID,
      AuthParameters: {
        REFRESH_TOKEN: refreshToken,
      },
    });

    const result = await cognitoClient.send(command);

    if (!result.AuthenticationResult) {
      res.status(401).json({ code: 'UNAUTHORIZED', message: 'Token refresh failed' });
      return;
    }

    res.json({
      accessToken: result.AuthenticationResult.AccessToken,
      idToken: result.AuthenticationResult.IdToken,
      expiresIn: result.AuthenticationResult.ExpiresIn,
    });
  } catch {
    res.status(401).json({ code: 'UNAUTHORIZED', message: 'Token refresh failed' });
  }
});

export default router;
