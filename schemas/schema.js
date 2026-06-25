import { GraphQLSchema, GraphQLObjectType, GraphQLString, GraphQLFloat, GraphQLList, GraphQLID } from "graphql";
import { User, Company } from "../database/models.js";



// types definition 

const companyType = new GraphQLObjectType({ // the return type of the query company  is object type with { consists of fields of id, name, address and users }
    name: "company",  // name of the type
    fields: () => ({  // we use fields function because the userType is not defined yet (in the same file) so we return function to avoid the error
        id: { type: GraphQLID },
        name: { type: GraphQLString },
        address: { type: GraphQLString },
        users: {
            type: new GraphQLList(userType), // list of user objects
            resolve: async (parent, args, context) => { // resolve the users field  (parent is the company object , args is input (no args in the query) , context is the dataloader instance  )
                if (!parent.users || parent.users.length === 0) return []; // parent is the company object  => so if no users return []
                return await context.userLoader.loadMany(parent.users); // load many users => we pass the user id to the dataloader  like this  context.userLoader.load(parent.users[0])
                // in file userLoader we pass the user ids to the dataloader 
            } 
        }
    })
});



const userType = new GraphQLObjectType({
    name: "user", // name of the type
    fields: () => ({ // we use fields function because the companyType is not defined yet (in the same file) so we return function to avoid the error
        id: { type: GraphQLID }, // return type is id 
        name: { type: GraphQLString }, // return type is name
        email: { type: GraphQLString }, // return type is email
        age: { type: GraphQLFloat }, // return type is age
        companies: {
            type: new GraphQLList(companyType), // list of company objects
            resolve: async (parent, args, context) => {
                if (!parent.companies || parent.companies.length === 0) return [];
                return await context.companyLoader.loadMany(parent.companies);
            }
        }
    })
});





// schema of the app used for the queries and mutations 
const schema = new GraphQLSchema({

    // query -- like get request used it like that 
    // {  users { id name age }  companies { id name address }  }
    query: new GraphQLObjectType({
        name: "query_test", // query name used for  query
        fields: {
            users: {
                type: new GraphQLList(userType), // return type is user object list 
                resolve: async () => await User.find() // get all users
            },
            companies: {
                type: new GraphQLList(companyType), // return type is company object list
                resolve: async () => await Company.find() // get all companies
            }
        }
    }),







    // mutation -- like post and put and delete request used it like that 
    
    mutation: new GraphQLObjectType({
        name: "mutation_test",
        fields: {

            // add new user like  { createUser(name: "youssef", email: "[EMAIL_ADDRESS]", age: 24, companies: ["1", "2"]) }
            createUser: {
                type: userType, // the return type is user object 
                args: { // the input type  
                    name: { type: GraphQLString }, 
                    email: { type: GraphQLString }, 
                    age: { type: GraphQLFloat }, 
                    companies: { type: new GraphQLList(GraphQLID) } // take ids not objects
                },
                resolve: async (parent, args) => {
                    const user = await User.create(args); // create new user 
                    if (args.companies && args.companies.length > 0) { // if user has companies
                        await Company.updateMany({ _id: { $in: args.companies } }, { $push: { users: user._id } }); // add the user id to the companies
                    }
                    return user; // return the user 
                }
            },



            // delete user like  { deleteUser(id: "1") }
            deleteUser: {
                type: GraphQLString, // the return type is string (success message)
                args: { id: { type: GraphQLID } }, // the input type  
                resolve: async (parent, { id }) => {
                    await User.findByIdAndDelete(id); // delete user
                    await Company.updateMany({}, { $pull: { users: id } }); // pull the user id from the companies
                    return "User deleted successfully";
                }
            },




            // update user like  { updateUser(id: "1", name: "youssef", email: "[EMAIL_ADDRESS]", age: 24, companies: ["1", "2"]) }
            updateUser: {
                type: userType, // the return type is user object 
                args: { // the input type  
                    id: { type: GraphQLID }, // the input type  
                    name: { type: GraphQLString }, // the input type  
                    email: { type: GraphQLString }, // the input type  
                    age: { type: GraphQLFloat }, // the input type  
                    companies: { type: new GraphQLList(GraphQLID) } // take ids not objects
                },
                resolve: async (parent, args) => {
                    const user = await User.findByIdAndUpdate(args.id, args, { new: true }); // update user
                    return user; // return the user 
                }
            },




            // -----------------------------------------------------------------------------------------------------------------




            // create company like  { createCompany(name: "youssef", address: "123 Main St") }
            createCompany: {
                type: companyType, // the return type is company object 
                args: { // the input type  
                    name: { type: GraphQLString }, // the input type  
                    address: { type: GraphQLString } // the input type  
                },
                resolve: async (parent, args) => await Company.create(args) // create new company and return it  
            },

            
            // delete company like  { deleteCompany(id: "1") }
            deleteCompany: {
                type: GraphQLString, // the return type is string (success message)
                args: { id: { type: GraphQLID } }, // the input type  
                resolve: async (parent, { id }) => {
                    await Company.findByIdAndDelete(id); // delete company
                    await User.updateMany({}, { $pull: { companies: id } }); // pull the company id from the users
                    return "Company deleted successfully";
                }
            },

            // update company like  { updateCompany(id: "1", name: "youssef", address: "123 Main St") }
            updateCompany: {
                type: companyType, // the return type is company object 
                args: { // the input type  
                    id: { type: GraphQLID }, // the input type  
                    name: { type: GraphQLString }, // the input type  
                    address: { type: GraphQLString } // the input type  
                },
                resolve: async (parent, args) => await Company.create(args) // create new company and return it  
            },
           
            
        }
    })
});

export default schema;