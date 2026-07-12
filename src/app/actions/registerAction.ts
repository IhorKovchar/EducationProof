"use server"

import { IRegisterUser } from "@/interfaces/registerType/registerType";
import { prisma } from "@/lib/prisma/prisma";
import { slugify } from "@/lib/slug/slug";
import { RegisterSchema } from "@/lib/zod";
import bcrypt from "bcrypt"

export async function registerUser(formData: FormData) {
    const validation = RegisterSchema.safeParse({
        name: formData.get("name"),
        email: formData.get("email"),
        password: formData.get("password")
    })

    if(!validation.success) {
        return {error: validation.error!.issues[0].message}
    }

    const {name, email, password} = validation.data as IRegisterUser

    const hashPassword = await bcrypt.hash(password, 10)

    await prisma.user.create({
        data: {
            name,
            email,
            password: hashPassword,
            slug: slugify(name)
        }
    })

    return { success: true }
}
