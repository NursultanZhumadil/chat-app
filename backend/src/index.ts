import express from 'express';
import { createServer } from 'http';
import { ApolloServer } from 'apollo-server-express';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { useServer } from 'graphql-ws/lib/use/ws';
import { WebSocketServer } from 'ws';
import mongoose from 'mongoose';
import cors from 'cors';
import path from 'path';
import { typeDefs } from './graphql/typeDefs';
import { resolvers } from './graphql/resolvers';
import { getContext } from './utils/context';
import { upload, getImageUrl } from './utils/fileUpload';
import { requireAuth } from './middleware/auth';

const PORT = process.env.PORT || 4000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/chatdb';

// Connect to MongoDB
mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  });

const app = express();

// CORS configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);

app.use(express.json());

// Serve static files (uploaded images)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Image upload endpoint
app.post('/api/upload', upload.single('image'), (req, res) => {
  try {
    const context = getContext(req);
    if (!context.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const imageUrl = getImageUrl(req.file.filename);
    const baseUrl = process.env.BASE_URL || `http://localhost:${PORT}`;
    res.json({ imageUrl: `${baseUrl}${imageUrl}` });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create schema
const schema = makeExecutableSchema({ typeDefs, resolvers });

// Create HTTP server
const httpServer = createServer(app);

// Create WebSocket server for subscriptions
const wsServer = new WebSocketServer({
  server: httpServer,
  path: '/graphql',
});

// Create Apollo Server
const server = new ApolloServer({
  schema,
  context: ({ req }) => getContext(req),
  plugins: [
    {
      async serverWillStart() {
        return {
          async drainServer() {
            await wsServerCleanup.dispose();
          },
        };
      },
    },
  ],
});

// Setup WebSocket server
const wsServerCleanup = useServer(
  {
    schema,
    context: async (ctx) => {
      // Extract token from connectionParams
      const token = (ctx.connectionParams as any)?.authorization;
      if (token && token.startsWith('Bearer ')) {
        try {
          const { verifyToken } = await import('./utils/auth');
          const payload = verifyToken(token.substring(7));
          return {
            userId: payload.userId,
            email: payload.email,
          };
        } catch (error) {
          return {};
        }
      }
      return {};
    },
  },
  wsServer
);

async function startServer() {
  await server.start();
  server.applyMiddleware({ app: app as any, path: '/graphql' });

  httpServer.listen(PORT, () => {
    console.log(`Server ready at http://localhost:${PORT}${server.graphqlPath}`);
    console.log(`WebSocket server ready at ws://localhost:${PORT}/graphql`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

