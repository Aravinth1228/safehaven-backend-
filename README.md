# SafeHaven Backend Server

Node.js backend server with ERC-2771 blockchain integration.

## Setup

```bash
npm install
```

## Configuration

Copy `.env.example` to `.env` and configure:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/safehaven
CONTRACT_ADDRESS=your_contract_address
FORWARDER_ADDRESS=your_forwarder_address
PRIVATE_KEY=your_relayer_private_key
CHAIN_ID=11155111
```

## Scripts

```bash
# Development
npm run dev

# Production
npm start

# Clear database
npm run clear-db

# Drop database
npm run drop-db

# Test
npm test
```

## API Endpoints

- `POST /api/requests` - Create emergency request
- `GET /api/requests` - Get all requests
- `GET /api/requests/:id` - Get specific request
- `PUT /api/requests/:id` - Update request
- `POST /api/volunteers` - Register volunteer
- `GET /api/volunteers` - Get all volunteers
