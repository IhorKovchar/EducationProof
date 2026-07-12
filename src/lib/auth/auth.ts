import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "../prisma/prisma"
import Credentials from "next-auth/providers/credentials"
import { LoginSchema } from "../zod"
import { ICredentials } from "@/interfaces/credentialType/credentialType"
import bcrypt from "bcrypt"

export const { handlers, auth, signIn, signOut } = NextAuth({
    adapter: PrismaAdapter(prisma),
    secret: process.env.AUTH_SECRET,
    providers: [
        Credentials({
            name: "credentials",
            credentials: {
                email: {label: "Email", type: "email"},
                password: {label: "Password", type: "password"}
            },
            authorize: async function(credentials) {
                const verified = LoginSchema.safeParse(credentials);

                if(!verified.success) {
                    return null
                }

                const { email, password } = verified.data as ICredentials;

                const user = await prisma.user.findUnique({
                    where: {email}
                })

                if(!user) {
                    return null
                }

                if(!user.password) {
                    return null
                }

                const ok = await bcrypt.compare(password, user.password)

                if(!ok) {
                    return null
                }

                return { id: String(user.id), name: user.name, email: user.email }
            }
        })
    ],
    session: {
        strategy: "jwt"
    }, 
    callbacks: {
        async jwt({token, user}) {
            if(user) {
                token.sub = user.id
            }
            return token
        },
        async session({session, token}) {
            if(token.sub && session.user) {
                session.user.id = token.sub
            }
            return session
        },
    }
})