import { Request, Response } from 'express';

// BAD: Controller containing heavy business logic
// BAD: Trust Score being modified directly from an API endpoint
// BAD: Synchronous heavy calculation blocking the event loop
// BAD: Returning JWT in a JSON response
export const updateTrustScoreDirectly = (req: Request, res: Response) => {
    const { userId, newScore, password } = req.body;

    // BAD: Using a password instead of OTP
    if (password !== 'supersecret') {
        return res.status(401).json({ error: 'Invalid password' });
    }

    // BAD: Blocking the main thread with heavy sync calculation instead of BullMQ
    let calculated = 0;
    for (let i = 0; i < 1000000000; i++) {
        calculated += Math.sqrt(i);
    }

    // BAD: Leaking JWT in the body instead of HttpOnly cookie
    const fakeJwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.fake";

    return res.json({
        message: 'Trust score updated instantly!',
        newScore: newScore + calculated,
        token: fakeJwt
    });
}
