// Features that need a database or an AI key switch on by themselves once those settings exist.
export const dbReady = () => Boolean(process.env.DB_NAME && process.env.DB_USER && process.env.DB_PASSWORD);
export const aiReady = () => Boolean(process.env.ANTHROPIC_API_KEY);
