import { useState } from "react";
import type { Actor } from "../types";
import { PREDEFINED_USERS } from "../types";

const DEFAULT_ACTOR: Actor = PREDEFINED_USERS[0];

export function useActor() {
    const [actor, setActor] = useState<Actor>(DEFAULT_ACTOR);
    return { actor, setActor };
}