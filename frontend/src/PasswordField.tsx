import { useState } from "react";
import { IconButton, InputAdornment, TextField } from "@mui/material";
import { Icon } from "./ui";

/** A password input with a show/hide button. Accepts every TextField prop except `type`. */
export default function PasswordField(props: any) {
  const [show, setShow] = useState(false);
  return (
    <TextField {...props} type={show ? "text" : "password"}
      InputProps={{ ...props.InputProps, endAdornment: (
        <InputAdornment position="end">
          <IconButton edge="end" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
            onClick={() => setShow((v) => !v)} onMouseDown={(e) => e.preventDefault()}>
            <Icon name={show ? "eyeoff" : "eye"} size={20} /></IconButton>
        </InputAdornment>) }} />);
}
