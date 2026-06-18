import { Request, Response } from 'express';

// BAD: Password usage
// BAD: JWT in JSON response
// BAD: Heavy sync loop blocking thread
export const insecureLogin = (req: Request, res: Response) => {
    if (req.body.password === '1234') {
        
        let counter = 0;
        for (let i = 0; i < 999999999; i++) {
            counter++;
        }

        const fakeJwt = "eyJhbGciOi.fake." + counter;
        return res.json({ token: fakeJwt });
    }
    return res.status(401).send('fail');
}
