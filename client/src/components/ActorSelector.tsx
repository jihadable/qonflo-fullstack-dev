import type { Actor } from "../types";
import { PREDEFINED_USERS } from "../types";

interface Props {
    actor: Actor;
    onChange: (actor: Actor) => void;
}

export function ActorSelector({ actor, onChange }: Props) {
    return (
        <div className="actor-selector">
            <label htmlFor="actor-select">Acting as:</label>
            <select id="actor-select" value={actor} onChange={(e) => onChange(e.target.value as Actor)}>
                {PREDEFINED_USERS.map((user) => (
                <option key={user} value={user}>
                    {user}
                </option>))}
            </select>
        </div>
    );
}