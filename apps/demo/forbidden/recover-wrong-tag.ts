import { View } from "spar"
import { ThreadError } from "../src/mail/Thread.tsx"

export const recoverByName = View.recover("ThreadLoadFailed", ThreadError)
