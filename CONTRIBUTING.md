# Contributing to RustChain Wallet

Thank you for your interest in improving the RustChain Wallet! Every contribution helps make RTC more accessible.

## Getting Started

```bash
# Clone the repo
git clone https://github.com/Scottcjn/rustchain-wallet.git
cd rustchain-wallet

# Install dependencies
npm install

# Copy environment config
cp .env.sample .env

# Start development server
npm run dev
```

The app runs at http://localhost:5173.

## Making Changes

1. **Fork** the repository
2. **Create a branch** from `master`: `git checkout -b fix/my-change`
3. **Make your changes** and test locally
4. **Commit** using [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `test:`, `chore:`
5. **Push** to your fork and open a **Pull Request**

## Code Style

- TypeScript strict mode
- React functional components with hooks
- Vite for bundling
- Keep security-sensitive code (key generation, signing) well-documented

## What to Work On

- Check [open issues](https://github.com/Scottcjn/rustchain-wallet/issues) for tasks
- Browse [rustchain-bounties](https://github.com/Scottcjn/rustchain-bounties/issues) for RTC-paid work
- Bug reports with reproduction steps are always welcome

## Security

If you find a security vulnerability, **do not open a public issue**. Email the maintainer directly or use GitHub's private vulnerability reporting.
