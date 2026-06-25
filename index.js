import express from "express";
import dotenv from "dotenv";
import connectDB from "./database/connection.js";
import cors from "cors";
import { graphqlHTTP } from "express-graphql";


import schema from "./schemas/schema.js";
import { createLoaders } from "./dataLoader/loaders.js";

dotenv.config();
const app = express();

connectDB();

app.use(cors());
app.use(express.json());

app.use('/graphql', graphqlHTTP((req, res) => {
    return {
        schema, 
        graphiql: true, // for graphql playground  --- dev only 
        context: createLoaders() // for data loaders  helps solve the N+1 query problem by batching 
    };
}));

app.listen(3000, () => {
    console.log("Server is running on port 3000");
});